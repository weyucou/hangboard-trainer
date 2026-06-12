// Active training screen — timer, phase indicator, voice coaching
// Keeps screen awake during workout via expo-keep-awake.
// Timer uses AppState + timestamp correction to handle backgrounding.

import React, { useEffect, useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  Vibration,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import {
  useWorkoutStore,
  selectCurrentGrip,
  selectTotalSets,
  selectCompletionPct,
} from '../../src/store/workoutStore';
import { useSettingsStore } from '../../src/store/settingsStore';
import { getStrings } from '../../src/i18n/strings';
import WorkoutTimer from '../../src/components/WorkoutTimer';
import { WorkoutPhase, GRIP_CONFIGS } from '../../src/data/workouts';
import { speak, stopSpeaking, randomCue } from '../../src/services/voiceService';
import { getCoachingCue } from '../../src/services/coachService';

const VIBRATION_HANG_START = [0, 200, 100, 200]; // pattern: wait 0, vibrate 200, wait 100, vibrate 200
const VIBRATION_SHORT = 150;

export default function TrainScreen() {
  const router = useRouter();
  useKeepAwake();

  const {
    protocol,
    phase,
    currentGripIndex,
    currentSet,
    currentRep,
    timerSec,
    isRunning,
    isPaused,
    setPhase,
    setTimer,
    advanceRep,
    advanceSet,
    advanceGrip,
    completeSession,
    stopWorkout,
    pauseWorkout,
    resumeWorkout,
  } = useWorkoutStore();

  const currentGrip = useWorkoutStore(selectCurrentGrip);
  const totalSets = useWorkoutStore(selectTotalSets);
  const completionPct = useWorkoutStore(selectCompletionPct);

  const { language } = useSettingsStore();
  const s = getStrings(language);
  const PHASE_CUES = s.phaseCues;

  const coachingFiredRef = useRef<Set<string>>(new Set());
  const [coachingText, setCoachingText] = useState('');
  const [timerDisplay, setTimerDisplay] = useState(timerSec);

  // Sync timer display to store on phase changes
  useEffect(() => {
    setTimerDisplay(timerSec);
    coachingFiredRef.current.clear();
  }, [timerSec, phase]);

  const fireCoaching = useCallback(
    async (trigger: string) => {
      if (!protocol || coachingFiredRef.current.has(trigger)) return;
      coachingFiredRef.current.add(trigger);

      let cue: string;
      try {
        cue = await getCoachingCue({
          protocol,
          phase,
          currentSet,
          totalSets,
          currentRep,
          totalReps: protocol.repsPerSet,
          currentGrip: currentGrip ?? 'half-crimp',
          sessionElapsedSec: 0,
          completionPct,
          language,
        });
      } catch {
        const phaseKey =
          phase === 'set-rest' ? 'set-rest' : phase === 'rest' ? 'rest' : phase;
        cue = protocol.phaseInstructions[phaseKey as WorkoutPhase] ?? '';
      }

      setCoachingText(cue);
      speak(cue, s.ttsLang);
    },
    [protocol, phase, currentSet, totalSets, currentRep, currentGrip, completionPct, language, s.ttsLang]
  );

  // Announce phase transitions
  useEffect(() => {
    if (!isRunning) return;

    switch (phase) {
      case 'warmup':
        speak(randomCue(PHASE_CUES.warmup), s.ttsLang);
        break;
      case 'hang':
        Vibration.vibrate(VIBRATION_HANG_START);
        speak(randomCue(PHASE_CUES.hangStart), s.ttsLang);
        fireCoaching('hang-start');
        break;
      case 'rest':
        Vibration.vibrate(VIBRATION_SHORT);
        speak(randomCue(PHASE_CUES.restStart), s.ttsLang);
        break;
      case 'set-rest':
        Vibration.vibrate(VIBRATION_SHORT);
        speak(randomCue(PHASE_CUES.setComplete), s.ttsLang);
        fireCoaching('set-rest');
        break;
      case 'complete':
        speak(randomCue(PHASE_CUES.sessionComplete), s.ttsLang);
        break;
    }
  }, [phase, isRunning, fireCoaching]);

  // Timer tick handler — updates local display without touching store every second
  const handleTick = useCallback((remaining: number) => {
    setTimerDisplay(remaining);

    // Countdown cues at 3, 2, 1
    if (remaining === 3) speak(PHASE_CUES.countdown3, s.ttsLang);
    if (remaining === 2) speak(PHASE_CUES.countdown2, s.ttsLang);
    if (remaining === 1) speak(PHASE_CUES.countdown1, s.ttsLang);
  }, [PHASE_CUES, s.ttsLang]);

  // Called when current timer reaches zero — advance the workout state machine
  const handleTimerComplete = useCallback(() => {
    if (!protocol) return;

    switch (phase) {
      case 'warmup': {
        // Transition to first hang
        const gripCfg = currentGrip ? GRIP_CONFIGS[currentGrip] : null;
        if (gripCfg) speak(PHASE_CUES.nextGrip(gripCfg.label), s.ttsLang);
        setPhase('hang');
        setTimer(protocol.hangDurationSec);
        break;
      }

      case 'hang': {
        const isLastRep = currentRep >= protocol.repsPerSet;
        const isLastSet = currentSet >= protocol.setsPerGrip;

        if (!isLastRep) {
          // More reps remain — short inter-rep rest
          advanceRep();
          setPhase('rest');
          setTimer(protocol.restBetweenRepsSec);
        } else if (!isLastSet) {
          // Last rep of set, more sets remain — set rest
          advanceSet();
          setPhase('set-rest');
          setTimer(protocol.interSetRestSec);
        } else {
          // Last rep of last set — try to advance to next grip
          const hasMoreGrips = advanceGrip();
          if (hasMoreGrips) {
            const nextGrip = protocol.gripPositions[currentGripIndex + 1];
            const nextGripCfg = nextGrip ? GRIP_CONFIGS[nextGrip] : null;
            if (nextGripCfg) speak(PHASE_CUES.nextGrip(nextGripCfg.label), s.ttsLang);
            setPhase('set-rest');
            setTimer(protocol.interSetRestSec);
          } else {
            // All grips and sets complete
            completeSession();
            setPhase('complete');
            setTimer(0);
          }
        }
        break;
      }

      case 'rest': {
        // Rest between reps — go back to hang
        setPhase('hang');
        setTimer(protocol.hangDurationSec);
        const setLabel = PHASE_CUES.setNumber(currentSet, totalSets);
        const repLabel = PHASE_CUES.repNumber(currentRep, protocol.repsPerSet);
        speak(`${setLabel} ${repLabel}`, s.ttsLang);
        break;
      }

      case 'set-rest': {
        // Rest between sets — start next hang
        setPhase('hang');
        setTimer(protocol.hangDurationSec);
        const setAnn = PHASE_CUES.setNumber(currentSet, totalSets);
        speak(setAnn, s.ttsLang);
        break;
      }

      case 'complete':
        break;
    }
  }, [
    protocol,
    phase,
    currentRep,
    currentSet,
    currentGrip,
    currentGripIndex,
    totalSets,
    advanceRep,
    advanceSet,
    advanceGrip,
    completeSession,
    setPhase,
    setTimer,
    PHASE_CUES,
    s.ttsLang,
  ]);

  function handleStop() {
    Alert.alert(
      s.stopWorkout,
      s.stopWorkoutMsg,
      [
        { text: s.cancel, style: 'cancel' },
        {
          text: s.stop,
          style: 'destructive',
          onPress: () => {
            stopSpeaking();
            stopWorkout();
            router.replace('/(tabs)/index');
          },
        },
      ]
    );
  }

  function handlePauseResume() {
    if (isPaused) {
      resumeWorkout();
    } else {
      pauseWorkout();
      stopSpeaking();
    }
  }

  // No active workout — redirect home
  if (!protocol || !isRunning) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>🏋️</Text>
          <Text style={styles.emptyTitle}>{s.noActiveWorkout}</Text>
          <Text style={styles.emptySubtitle}>{s.noActiveWorkoutMsg}</Text>
          <TouchableOpacity style={styles.homeButton} onPress={() => router.push('/(tabs)/index')}>
            <Text style={styles.homeButtonText}>{s.chooseWorkout}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const currentGripConfig = currentGrip ? GRIP_CONFIGS[currentGrip] : null;
  const isComplete = phase === 'complete';

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.protocolName}>{protocol.name}</Text>
            {currentGripConfig && (
              <Text style={styles.gripLabel}>
                {currentGripConfig.label} · {currentGripConfig.edgeSizeMm}mm edge
              </Text>
            )}
          </View>
          <View style={styles.progressBadge}>
            <Text style={styles.progressText}>{completionPct}%</Text>
          </View>
        </View>

        {/* Set/Rep Progress */}
        {!isComplete && phase !== 'warmup' && (
          <View style={styles.progressRow}>
            <View style={styles.progressItem}>
              <Text style={styles.progressValue}>{currentSet}</Text>
              <Text style={styles.progressItemLabel}>{s.setOf(currentSet, totalSets)}</Text>
            </View>
            <View style={styles.progressSeparator} />
            <View style={styles.progressItem}>
              <Text style={styles.progressValue}>{currentRep}</Text>
              <Text style={styles.progressItemLabel}>{s.repOf(currentRep, protocol.repsPerSet)}</Text>
            </View>
            <View style={styles.progressSeparator} />
            <View style={styles.progressItem}>
              <Text style={styles.progressValue}>{currentGripIndex + 1}</Text>
              <Text style={styles.progressItemLabel}>{s.gripOf(currentGripIndex + 1, protocol.gripPositions.length)}</Text>
            </View>
          </View>
        )}

        {/* Timer */}
        <View style={styles.timerContainer}>
          <WorkoutTimer
            seconds={timerDisplay}
            phase={phase}
            isRunning={isRunning}
            isPaused={isPaused}
            onTick={handleTick}
            onComplete={handleTimerComplete}
          />
        </View>

        {/* Coaching text */}
        {coachingText ? (
          <View style={styles.coachingBox}>
            <Text style={styles.coachingIcon}>🎯</Text>
            <Text style={styles.coachingText}>{coachingText}</Text>
          </View>
        ) : (
          <View style={styles.coachingBox}>
            <Text style={styles.coachingIcon}>💬</Text>
            <Text style={styles.coachingText}>
              {protocol.phaseInstructions[phase] ?? ''}
            </Text>
          </View>
        )}

        {/* Session complete */}
        {isComplete && (
          <View style={styles.completeBox}>
            <View style={styles.completeIconWrap}>
              <Ionicons name="trophy" size={48} color="#F59E0B" /></View>
            <Text style={styles.completeTitle}>{s.sessionComplete}</Text>
            <Text style={styles.completeSubtitle}>{protocol.cooldownCue}</Text>
            <TouchableOpacity
              style={styles.doneButton}
              onPress={() => {
                stopWorkout();
                router.replace('/(tabs)/history');
              }}
            >
              <Text style={styles.doneButtonText}>{s.viewHistory}</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Controls */}
        {!isComplete && (
          <View style={styles.controls}>
            <TouchableOpacity style={styles.stopButton} onPress={handleStop}>
              <Text style={styles.stopButtonText}>{s.stop}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.pauseButton, isPaused && styles.resumeButton]}
              onPress={handlePauseResume}
            >
              <Text style={styles.pauseButtonText}>{isPaused ? s.resume : s.pause}</Text>
            </TouchableOpacity>
          </View>
        )}

        {isPaused && (
          <View style={styles.pausedBanner}>
            <Text style={styles.pausedText}>{s.paused}</Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#111827',
  },
  container: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  protocolName: {
    color: '#F9FAFB',
    fontSize: 22,
    fontWeight: '700',
  },
  gripLabel: {
    color: '#9CA3AF',
    fontSize: 14,
    marginTop: 2,
  },
  progressBadge: {
    backgroundColor: '#1F2937',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  progressText: {
    color: '#9CA3AF',
    fontSize: 13,
    fontWeight: '600',
  },
  progressRow: {
    flexDirection: 'row',
    backgroundColor: '#1F2937',
    borderRadius: 12,
    paddingVertical: 14,
    marginBottom: 12,
  },
  progressItem: {
    flex: 1,
    alignItems: 'center',
  },
  progressValue: {
    color: '#F9FAFB',
    fontSize: 24,
    fontWeight: '700',
  },
  progressItemLabel: {
    color: '#6B7280',
    fontSize: 11,
    marginTop: 2,
  },
  progressSeparator: {
    width: 1,
    backgroundColor: '#374151',
  },
  timerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  coachingBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#1F2937',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    gap: 10,
  },
  coachingIcon: {
    fontSize: 18,
  },
  coachingText: {
    color: '#D1D5DB',
    fontSize: 15,
    flex: 1,
    lineHeight: 22,
  },
  controls: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  stopButton: {
    flex: 1,
    backgroundColor: '#7F1D1D',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  stopButtonText: {
    color: '#FCA5A5',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 1,
  },
  pauseButton: {
    flex: 2,
    backgroundColor: '#1F2937',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#374151',
  },
  resumeButton: {
    backgroundColor: '#1E3A5F',
    borderColor: '#3B82F6',
  },
  pauseButtonText: {
    color: '#F9FAFB',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 1,
  },
  pausedBanner: {
    backgroundColor: '#F59E0B22',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#F59E0B44',
  },
  pausedText: {
    color: '#F59E0B',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 2,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    color: '#F9FAFB',
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    color: '#9CA3AF',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  homeButton: {
    backgroundColor: '#3B82F6',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
  },
  homeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  completeBox: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 20,
    backgroundColor: '#1F2937',
    borderRadius: 16,
    marginBottom: 20,
  },
  completeIconWrap: {
    marginBottom: 12,
    alignItems: 'center',
  },
  completeTitle: {
    color: '#F9FAFB',
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 8,
  },
  completeSubtitle: {
    color: '#9CA3AF',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  doneButton: {
    backgroundColor: '#3B82F6',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
  },
  doneButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});

// Countdown timer component with large display
// Uses setInterval with timestamp correction to handle backgrounding.

import React, { useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, AppState, AppStateStatus } from 'react-native';
import { WorkoutPhase } from '../data/workouts';

interface WorkoutTimerProps {
  seconds: number;
  phase: WorkoutPhase;
  isRunning: boolean;
  isPaused: boolean;
  onTick: (remaining: number) => void;
  onComplete: () => void;
}

const PHASE_COLORS: Record<WorkoutPhase, string> = {
  warmup: '#F59E0B',   // amber
  hang: '#EF4444',     // red — action phase
  rest: '#10B981',     // green — recovery
  'set-rest': '#3B82F6', // blue — longer rest
  complete: '#8B5CF6', // purple — done
};

const PHASE_LABELS: Record<WorkoutPhase, string> = {
  warmup: 'WARM UP',
  hang: 'HANG',
  rest: 'REST',
  'set-rest': 'SET REST',
  complete: 'COMPLETE',
};

export default function WorkoutTimer({
  seconds,
  phase,
  isRunning,
  isPaused,
  onTick,
  onComplete,
}: WorkoutTimerProps) {
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const remainingRef = useRef(seconds);
  const pausedAtRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(Date.now());
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  // Sync ref when prop changes (new phase starts)
  useEffect(() => {
    remainingRef.current = seconds;
  }, [seconds]);

  const clearTimer = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const startTicking = useCallback(() => {
    clearTimer();
    lastTickRef.current = Date.now();

    intervalRef.current = setInterval(() => {
      if (pausedAtRef.current !== null) return; // paused — skip tick

      const now = Date.now();
      const delta = Math.round((now - lastTickRef.current) / 1000);
      lastTickRef.current = now;

      remainingRef.current = Math.max(0, remainingRef.current - delta);
      onTick(remainingRef.current);

      if (remainingRef.current <= 0) {
        clearTimer();
        onComplete();
      }
    }, 1000);
  }, [clearTimer, onTick, onComplete]);

  // Handle app foregrounding — reconcile timer drift from background
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      const prev = appStateRef.current;
      appStateRef.current = nextState;

      if (prev.match(/inactive|background/) && nextState === 'active') {
        // Returned from background — correct elapsed time
        if (isRunning && !isPaused && pausedAtRef.current === null) {
          const now = Date.now();
          const elapsedSinceLastTick = Math.round((now - lastTickRef.current) / 1000);
          if (elapsedSinceLastTick > 1) {
            remainingRef.current = Math.max(0, remainingRef.current - elapsedSinceLastTick);
            onTick(remainingRef.current);
            lastTickRef.current = now;
            if (remainingRef.current <= 0) {
              onComplete();
            }
          }
        }
      }
    });

    return () => subscription.remove();
  }, [isRunning, isPaused, onTick, onComplete]);

  useEffect(() => {
    if (isRunning && !isPaused) {
      pausedAtRef.current = null;
      startTicking();
    } else if (isPaused) {
      pausedAtRef.current = Date.now();
      clearTimer();
    } else {
      clearTimer();
    }

    return clearTimer;
  }, [isRunning, isPaused, startTicking, clearTimer]);

  const phaseColor = PHASE_COLORS[phase];
  const phaseLabel = PHASE_LABELS[phase];

  const displayMinutes = Math.floor(seconds / 60);
  const displaySeconds = seconds % 60;
  const timeString =
    displayMinutes > 0
      ? `${displayMinutes}:${String(displaySeconds).padStart(2, '0')}`
      : String(seconds);

  return (
    <View style={styles.container}>
      <View style={[styles.phaseTag, { backgroundColor: phaseColor + '33' }]}>
        <Text style={[styles.phaseLabel, { color: phaseColor }]}>{phaseLabel}</Text>
      </View>
      <Text style={[styles.timeDisplay, { color: phaseColor }]}>{timeString}</Text>
      <Text style={styles.timeUnit}>{displayMinutes > 0 ? 'min:sec' : 'seconds'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
  },
  phaseTag: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 16,
  },
  phaseLabel: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 2,
  },
  timeDisplay: {
    fontSize: 96,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    lineHeight: 100,
  },
  timeUnit: {
    color: '#6B7280',
    fontSize: 13,
    marginTop: 8,
    letterSpacing: 1,
  },
});

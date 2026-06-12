// Max Hang Test screen — stopwatch-style timer to record maximum hang duration
// Tap START HANG to begin, tap RELEASE when you let go; records saved per grip position.

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Alert,
  Vibration,
} from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { useMaxHangStore, selectPersonalBestForGrip, selectRecentForGrip } from '../../src/store/maxHangStore';
import { useSettingsStore } from '../../src/store/settingsStore';
import { getStrings } from '../../src/i18n/strings';
import { GripPosition, GRIP_CONFIGS } from '../../src/data/workouts';
import { speak } from '../../src/services/voiceService';

const GRIP_ORDER: GripPosition[] = [
  'half-crimp',
  'open-hand',
  'three-finger-drag',
  'full-crimp',
  'pinch',
  'two-finger-pocket',
];

function formatMs(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const frac = Math.floor((ms % 1000) / 10);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins > 0) {
    return `${mins}:${String(secs).padStart(2, '0')}.${String(frac).padStart(2, '0')}`;
  }
  return `${String(secs).padStart(2, '0')}.${String(frac).padStart(2, '0')}`;
}

function formatDate(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) +
    ' ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

export default function MaxHangScreen() {
  useKeepAwake();

  const { language } = useSettingsStore();
  const s = getStrings(language);

  const { records, addRecord, clearRecords } = useMaxHangStore();

  const [selectedGrip, setSelectedGrip] = useState<GripPosition>('half-crimp');
  const [isHanging, setIsHanging] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [lastRecordedMs, setLastRecordedMs] = useState<number | null>(null);
  const [isNewPB, setIsNewPB] = useState(false);

  const startTimeRef = useRef<number>(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const pb = selectPersonalBestForGrip(records, selectedGrip);
  const recentAttempts = selectRecentForGrip(records, selectedGrip, 10);

  // Reset display when grip changes
  useEffect(() => {
    if (!isHanging) {
      setElapsedMs(0);
      setLastRecordedMs(null);
      setIsNewPB(false);
    }
  }, [selectedGrip, isHanging]);

  const stopTimer = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const handleStartHang = useCallback(() => {
    setIsHanging(true);
    setElapsedMs(0);
    setLastRecordedMs(null);
    setIsNewPB(false);
    startTimeRef.current = Date.now();
    Vibration.vibrate(100);

    intervalRef.current = setInterval(() => {
      setElapsedMs(Date.now() - startTimeRef.current);
    }, 50);
  }, []);

  const handleRelease = useCallback(() => {
    stopTimer();
    const durationMs = Date.now() - startTimeRef.current;
    const durationSec = Math.round(durationMs / 1000);

    setIsHanging(false);
    setElapsedMs(durationMs);
    setLastRecordedMs(durationMs);
    Vibration.vibrate([0, 150, 100, 150]);

    const prevBest = pb ? pb.durationSec : 0;
    const newPB = durationSec > prevBest;
    setIsNewPB(newPB);

    addRecord(selectedGrip, durationSec);

    if (newPB) {
      speak(s.maxHangNewPB, s.ttsLang);
    }
  }, [stopTimer, pb, addRecord, selectedGrip, language, s]);

  useEffect(() => () => stopTimer(), [stopTimer]);

  const handleClearHistory = useCallback(() => {
    Alert.alert(s.maxHangClearHistory, s.maxHangClearHistoryMsg, [
      { text: s.cancel, style: 'cancel' },
      { text: s.clear, style: 'destructive', onPress: clearRecords },
    ]);
  }, [s, clearRecords]);

  const pbMs = pb ? pb.durationSec * 1000 : 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>{s.maxHangTitle}</Text>
          <Text style={styles.subtitle}>{s.maxHangSubtitle}</Text>
        </View>

        {/* Grip selector */}
        <Text style={styles.sectionLabel}>{s.maxHangSelectGrip}</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.gripScroll}
          contentContainerStyle={styles.gripScrollContent}
        >
          {GRIP_ORDER.map((grip) => {
            const config = GRIP_CONFIGS[grip];
            const isSelected = selectedGrip === grip;
            return (
              <TouchableOpacity
                key={grip}
                style={[styles.gripChip, isSelected && styles.gripChipActive]}
                onPress={() => !isHanging && setSelectedGrip(grip)}
                disabled={isHanging}
              >
                <Text style={[styles.gripChipText, isSelected && styles.gripChipTextActive]}>
                  {config.label}
                </Text>
                <Text style={[styles.gripEdgeText, isSelected && styles.gripEdgeTextActive]}>
                  {config.edgeSizeMm}mm
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* PB Banner */}
        {pb && (
          <View style={styles.pbBanner}>
            <Text style={styles.pbLabel}>{s.maxHangPersonalBest}</Text>
            <Text style={styles.pbValue}>{s.maxHangSeconds(pb.durationSec)}</Text>
          </View>
        )}

        {/* Stopwatch */}
        <View style={[styles.stopwatch, isHanging && styles.stopwatchActive]}>
          <Text style={[styles.stopwatchTime, isHanging && styles.stopwatchTimeActive]}>
            {formatMs(elapsedMs)}
          </Text>
          {isNewPB && lastRecordedMs !== null && (
            <View style={styles.newPBBadge}>
              <Text style={styles.newPBText}>{s.maxHangNewPB}</Text>
            </View>
          )}
        </View>

        {/* Action button */}
        {!isHanging ? (
          <TouchableOpacity style={styles.startButton} onPress={handleStartHang}>
            <Text style={styles.startButtonText}>{s.maxHangStartHang}</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.releaseButton} onPress={handleRelease}>
            <Text style={styles.releaseButtonText}>{s.maxHangRelease}</Text>
          </TouchableOpacity>
        )}

        {/* Last result */}
        {lastRecordedMs !== null && !isHanging && (
          <View style={styles.resultRow}>
            <Text style={styles.resultLabel}>
              {language === 'ja' ? '記録：' : 'Recorded: '}
            </Text>
            <Text style={styles.resultValue}>{s.maxHangSeconds(Math.round(lastRecordedMs / 1000))}</Text>
          </View>
        )}

        {/* Recent attempts */}
        <View style={styles.historyHeader}>
          <Text style={styles.sectionLabel}>{s.maxHangLastAttempts}</Text>
          {recentAttempts.length > 0 && (
            <TouchableOpacity onPress={handleClearHistory}>
              <Text style={styles.clearText}>{s.clear}</Text>
            </TouchableOpacity>
          )}
        </View>

        {recentAttempts.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>{s.maxHangNoAttempts}</Text>
            <Text style={styles.emptyMsg}>{s.maxHangNoAttemptsMsg}</Text>
          </View>
        ) : (
          <View style={styles.attemptsList}>
            {/* Progress bars */}
            {recentAttempts.map((record, index) => {
              const maxInList = Math.max(...recentAttempts.map((r) => r.durationSec));
              const barPct = maxInList > 0 ? record.durationSec / maxInList : 0;
              const isPB = pb && record.id === pb.id;
              return (
                <View key={record.id} style={styles.attemptRow}>
                  <Text style={styles.attemptIndex}>{recentAttempts.length - index}</Text>
                  <View style={styles.attemptBarContainer}>
                    <View style={[styles.attemptBar, { width: `${barPct * 100}%` as any }, isPB && styles.attemptBarPB]} />
                  </View>
                  <Text style={[styles.attemptDuration, isPB && styles.attemptDurationPB]}>
                    {s.maxHangSeconds(record.durationSec)}
                  </Text>
                  <Text style={styles.attemptDate}>{formatDate(record.recordedAt)}</Text>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#111827',
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  header: {
    paddingTop: 20,
    paddingBottom: 16,
  },
  title: {
    color: '#F9FAFB',
    fontSize: 26,
    fontWeight: '800',
    marginBottom: 4,
  },
  subtitle: {
    color: '#9CA3AF',
    fontSize: 13,
    lineHeight: 18,
  },
  sectionLabel: {
    color: '#6B7280',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 10,
    marginTop: 4,
  },
  gripScroll: {
    marginBottom: 16,
  },
  gripScrollContent: {
    gap: 8,
    paddingRight: 4,
  },
  gripChip: {
    backgroundColor: '#1F2937',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#374151',
    alignItems: 'center',
  },
  gripChipActive: {
    backgroundColor: '#1E3A5F',
    borderColor: '#3B82F6',
  },
  gripChipText: {
    color: '#9CA3AF',
    fontSize: 13,
    fontWeight: '600',
  },
  gripChipTextActive: {
    color: '#93C5FD',
  },
  gripEdgeText: {
    color: '#6B7280',
    fontSize: 10,
    marginTop: 2,
  },
  gripEdgeTextActive: {
    color: '#60A5FA',
  },
  pbBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1F2937',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 16,
    borderLeftWidth: 3,
    borderLeftColor: '#F59E0B',
  },
  pbLabel: {
    color: '#F59E0B',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  pbValue: {
    color: '#FCD34D',
    fontSize: 20,
    fontWeight: '800',
  },
  stopwatch: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1F2937',
    borderRadius: 20,
    paddingVertical: 32,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#374151',
    position: 'relative',
  },
  stopwatchActive: {
    borderColor: '#EF4444',
    backgroundColor: '#1F0A0A',
  },
  stopwatchTime: {
    color: '#F9FAFB',
    fontSize: 72,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    letterSpacing: -2,
  },
  stopwatchTimeActive: {
    color: '#FCA5A5',
  },
  newPBBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: '#F59E0B',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  newPBText: {
    color: '#000',
    fontSize: 11,
    fontWeight: '800',
  },
  startButton: {
    backgroundColor: '#EF4444',
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
    marginBottom: 12,
  },
  startButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 2,
  },
  releaseButton: {
    backgroundColor: '#10B981',
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
    marginBottom: 12,
  },
  releaseButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 2,
  },
  resultRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'baseline',
    marginBottom: 20,
    gap: 4,
  },
  resultLabel: {
    color: '#6B7280',
    fontSize: 14,
  },
  resultValue: {
    color: '#10B981',
    fontSize: 22,
    fontWeight: '700',
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    marginTop: 8,
  },
  clearText: {
    color: '#EF4444',
    fontSize: 13,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 32,
    backgroundColor: '#1F2937',
    borderRadius: 12,
  },
  emptyTitle: {
    color: '#9CA3AF',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  emptyMsg: {
    color: '#6B7280',
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: 20,
    lineHeight: 18,
  },
  attemptsList: {
    backgroundColor: '#1F2937',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 12,
    gap: 4,
  },
  attemptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 10,
  },
  attemptIndex: {
    color: '#6B7280',
    fontSize: 12,
    width: 20,
    textAlign: 'right',
  },
  attemptBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: '#374151',
    borderRadius: 4,
    overflow: 'hidden',
  },
  attemptBar: {
    height: '100%',
    backgroundColor: '#3B82F6',
    borderRadius: 4,
  },
  attemptBarPB: {
    backgroundColor: '#F59E0B',
  },
  attemptDuration: {
    color: '#F9FAFB',
    fontSize: 15,
    fontWeight: '700',
    width: 44,
    textAlign: 'right',
  },
  attemptDurationPB: {
    color: '#FCD34D',
  },
  attemptDate: {
    color: '#6B7280',
    fontSize: 10,
    width: 80,
    textAlign: 'right',
  },
});

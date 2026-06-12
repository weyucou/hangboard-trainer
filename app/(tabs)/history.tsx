// Session history screen — past workouts with stats

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useWorkoutStore, CompletedSession } from '../../src/store/workoutStore';
import { GRIP_CONFIGS } from '../../src/data/workouts';

function formatDate(timestamp: number): string {
  const d = new Date(timestamp);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatDurationSec(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

function SessionCard({ session }: { session: CompletedSession }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.protocolName}>{session.protocolName}</Text>
        <Text style={styles.duration}>{formatDurationSec(session.durationSec)}</Text>
      </View>
      <Text style={styles.date}>{formatDate(session.startedAt)}</Text>

      <View style={styles.statsRow}>
        <StatItem label="Sets" value={String(session.totalSets)} />
        <StatItem label="Grips" value={String(session.gripPositions.length)} />
      </View>

      {session.gripPositions.length > 0 && (
        <View style={styles.gripsRow}>
          {session.gripPositions.map((grip) => (
            <View key={grip} style={styles.gripChip}>
              <Text style={styles.gripChipText}>{GRIP_CONFIGS[grip]?.label ?? grip}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function StatItem({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statItem}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export default function HistoryScreen() {
  const { completedSessions, clearHistory } = useWorkoutStore();

  function handleClearHistory() {
    Alert.alert(
      'Clear History',
      'Delete all session records? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear', style: 'destructive', onPress: clearHistory },
      ]
    );
  }

  const totalSessions = completedSessions.length;
  const totalDurationSec = completedSessions.reduce((sum, s) => sum + s.durationSec, 0);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>History</Text>
          {totalSessions > 0 && (
            <TouchableOpacity onPress={handleClearHistory}>
              <Text style={styles.clearText}>Clear</Text>
            </TouchableOpacity>
          )}
        </View>

        {totalSessions > 0 && (
          <View style={styles.summaryRow}>
            <SummaryItem label="Sessions" value={String(totalSessions)} />
            <SummaryItem label="Total Time" value={formatDurationSec(totalDurationSec)} />
          </View>
        )}

        {totalSessions === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📋</Text>
            <Text style={styles.emptyTitle}>No Sessions Yet</Text>
            <Text style={styles.emptySubtitle}>
              Complete a workout to see your session history here.
            </Text>
          </View>
        ) : (
          completedSessions.map((session) => (
            <SessionCard key={session.id} session={session} />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryItem}>
      <Text style={styles.summaryValue}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#111827',
  },
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 24,
    paddingBottom: 20,
  },
  title: {
    color: '#F9FAFB',
    fontSize: 32,
    fontWeight: '800',
  },
  clearText: {
    color: '#EF4444',
    fontSize: 15,
    fontWeight: '600',
  },
  summaryRow: {
    flexDirection: 'row',
    backgroundColor: '#1F2937',
    borderRadius: 12,
    marginBottom: 20,
    padding: 16,
    gap: 8,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryValue: {
    color: '#F9FAFB',
    fontSize: 28,
    fontWeight: '700',
  },
  summaryLabel: {
    color: '#6B7280',
    fontSize: 12,
    marginTop: 2,
  },
  card: {
    backgroundColor: '#1F2937',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#374151',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  protocolName: {
    color: '#F9FAFB',
    fontSize: 17,
    fontWeight: '700',
    flex: 1,
  },
  duration: {
    color: '#3B82F6',
    fontSize: 15,
    fontWeight: '600',
  },
  date: {
    color: '#6B7280',
    fontSize: 13,
    marginBottom: 14,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 12,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    color: '#F9FAFB',
    fontSize: 22,
    fontWeight: '700',
  },
  statLabel: {
    color: '#6B7280',
    fontSize: 11,
  },
  gripsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  gripChip: {
    backgroundColor: '#374151',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  gripChipText: {
    color: '#D1D5DB',
    fontSize: 12,
  },
  emptyState: {
    paddingTop: 80,
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    color: '#F9FAFB',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    color: '#9CA3AF',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
  },
});

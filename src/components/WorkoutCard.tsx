// Workout protocol selection card

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { WorkoutProtocol } from '../data/workouts';
import { useSettingsStore } from '../store/settingsStore';
import { getStrings } from '../i18n/strings';

interface WorkoutCardProps {
  protocol: WorkoutProtocol;
  onSelect: (protocol: WorkoutProtocol) => void;
}

const DIFFICULTY_COLORS = {
  beginner: '#10B981',
  intermediate: '#F59E0B',
  advanced: '#EF4444',
};

export default function WorkoutCard({ protocol, onSelect }: WorkoutCardProps) {
  const { language } = useSettingsStore();
  const s = getStrings(language);

  const diffColor = DIFFICULTY_COLORS[protocol.difficulty];
  const diffLabel = s.difficulty[protocol.difficulty].toUpperCase();

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => onSelect(protocol)}
      activeOpacity={0.75}
    >
      <View style={styles.header}>
        <Text style={styles.name}>{protocol.name}</Text>
        <View style={[styles.diffBadge, { backgroundColor: diffColor + '22' }]}>
          <Text style={[styles.diffLabel, { color: diffColor }]}>{diffLabel}</Text>
        </View>
      </View>

      <Text style={styles.description}>{protocol.description}</Text>

      <View style={styles.statsRow}>
        <Stat label="Hang" value={`${protocol.hangDurationSec}s`} />
        <Stat label="Rest" value={`${protocol.restBetweenRepsSec}s`} />
        <Stat label="Reps" value={String(protocol.repsPerSet)} />
        <Stat label="Sets" value={String(protocol.setsPerGrip)} />
        <Stat label="Est." value={`${protocol.totalDurationEstimateMin}m`} />
      </View>

      <View style={styles.goalRow}>
        <Text style={styles.goalLabel}>Goal: </Text>
        <Text style={styles.goalText}>{protocol.goal}</Text>
      </View>
    </TouchableOpacity>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1F2937',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#374151',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  name: {
    color: '#F9FAFB',
    fontSize: 20,
    fontWeight: '700',
    flex: 1,
  },
  diffBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  diffLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  description: {
    color: '#9CA3AF',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#374151',
  },
  stat: {
    alignItems: 'center',
  },
  statValue: {
    color: '#F9FAFB',
    fontSize: 18,
    fontWeight: '700',
  },
  statLabel: {
    color: '#6B7280',
    fontSize: 11,
    marginTop: 2,
  },
  goalRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  goalLabel: {
    color: '#6B7280',
    fontSize: 13,
  },
  goalText: {
    color: '#D1D5DB',
    fontSize: 13,
    flex: 1,
  },
});

// Home screen — workout protocol selection

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import WorkoutCard from '../../src/components/WorkoutCard';
import { WORKOUT_PROTOCOLS, WorkoutProtocol } from '../../src/data/workouts';
import { useWorkoutStore } from '../../src/store/workoutStore';
import { isAIEnabled } from '../../src/services/coachService';

export default function HomeScreen() {
  const router = useRouter();
  const { startWorkout, isRunning } = useWorkoutStore();
  const aiEnabled = isAIEnabled();

  function handleSelectProtocol(protocol: WorkoutProtocol) {
    if (isRunning) {
      Alert.alert(
        'Session In Progress',
        'A workout is already running. Stop it first before starting a new one.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Go to Training',
            onPress: () => router.push('/(tabs)/train'),
          },
        ]
      );
      return;
    }
    startWorkout(protocol);
    router.push('/(tabs)/train');
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Hangboard Trainer</Text>
          <Text style={styles.subtitle}>Evidence-based finger strength training</Text>
        </View>

        {!aiEnabled && (
          <View style={styles.aiBanner}>
            <Text style={styles.aiBannerIcon}>⚡</Text>
            <Text style={styles.aiBannerText}>
              Set EXPO_PUBLIC_ANTHROPIC_API_KEY to enable AI voice coaching.
              Fallback cues active.
            </Text>
          </View>
        )}

        {aiEnabled && (
          <View style={[styles.aiBanner, styles.aiBannerActive]}>
            <Text style={styles.aiBannerIcon}>🤖</Text>
            <Text style={[styles.aiBannerText, styles.aiBannerActiveText]}>
              AI coaching active — Claude will guide you through each phase.
            </Text>
          </View>
        )}

        <Text style={styles.sectionTitle}>Choose Your Protocol</Text>
        <Text style={styles.sectionSubtitle}>
          Based on research by Eva López-Rivera, Lattice Training, and peer-reviewed sport science.
        </Text>

        {WORKOUT_PROTOCOLS.map((protocol) => (
          <WorkoutCard
            key={protocol.id}
            protocol={protocol}
            onSelect={handleSelectProtocol}
          />
        ))}

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Research sources: López-Rivera & González-Badillo (2019), Frontiers in Sports (2022),
            Gilmore et al. (2024)
          </Text>
        </View>
      </ScrollView>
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
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  header: {
    paddingTop: 24,
    paddingBottom: 20,
  },
  title: {
    color: '#F9FAFB',
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    color: '#9CA3AF',
    fontSize: 15,
    marginTop: 4,
  },
  aiBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#1F2937',
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#374151',
    gap: 10,
  },
  aiBannerActive: {
    borderColor: '#3B82F6',
    backgroundColor: '#1E3A5F22',
  },
  aiBannerIcon: {
    fontSize: 18,
    marginTop: 1,
  },
  aiBannerText: {
    color: '#9CA3AF',
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },
  aiBannerActiveText: {
    color: '#93C5FD',
  },
  sectionTitle: {
    color: '#F9FAFB',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 6,
  },
  sectionSubtitle: {
    color: '#6B7280',
    fontSize: 13,
    marginBottom: 20,
    lineHeight: 18,
  },
  footer: {
    marginTop: 8,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#1F2937',
  },
  footerText: {
    color: '#4B5563',
    fontSize: 12,
    lineHeight: 18,
  },
});

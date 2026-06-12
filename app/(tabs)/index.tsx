// Home screen — workout protocol selection

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import WorkoutCard from '../../src/components/WorkoutCard';
import { WORKOUT_PROTOCOLS, WorkoutProtocol } from '../../src/data/workouts';
import { useWorkoutStore } from '../../src/store/workoutStore';
import { useSettingsStore } from '../../src/store/settingsStore';
import { getStrings } from '../../src/i18n/strings';
import { isAIEnabled } from '../../src/services/coachService';

export default function HomeScreen() {
  const router = useRouter();
  const { startWorkout, isRunning } = useWorkoutStore();
  const { language, toggleLanguage } = useSettingsStore();
  const s = getStrings(language);
  const aiEnabled = isAIEnabled();

  function handleSelectProtocol(protocol: WorkoutProtocol) {
    if (isRunning) {
      Alert.alert(
        s.sessionInProgress,
        s.sessionInProgressMsg,
        [
          { text: s.cancel, style: 'cancel' },
          {
            text: s.goToTraining,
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
          <View>
            <Text style={styles.title}>{s.appTitle}</Text>
            <Text style={styles.subtitle}>{s.appSubtitle}</Text>
          </View>
          <TouchableOpacity style={styles.langToggle} onPress={toggleLanguage}>
            <Text style={styles.langToggleText}>{language === 'en' ? '日本語' : 'EN'}</Text>
          </TouchableOpacity>
        </View>

        {!aiEnabled && (
          <View style={styles.aiBanner}>
            <Text style={styles.aiBannerIcon}>⚡</Text>
            <Text style={styles.aiBannerText}>{s.aiDisabled}</Text>
          </View>
        )}

        {aiEnabled && (
          <View style={[styles.aiBanner, styles.aiBannerActive]}>
            <Text style={styles.aiBannerIcon}>🤖</Text>
            <Text style={[styles.aiBannerText, styles.aiBannerActiveText]}>{s.aiEnabled}</Text>
          </View>
        )}

        <Text style={styles.sectionTitle}>{s.chooseProtocol}</Text>
        <Text style={styles.sectionSubtitle}>{s.researchSources}</Text>

        {WORKOUT_PROTOCOLS.map((protocol) => (
          <WorkoutCard
            key={protocol.id}
            protocol={protocol}
            onSelect={handleSelectProtocol}
          />
        ))}

        <View style={styles.footer}>
          <Text style={styles.footerText}>{s.researchFooter}</Text>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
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
  langToggle: {
    backgroundColor: '#1F2937',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#3B82F6',
    marginTop: 6,
  },
  langToggleText: {
    color: '#93C5FD',
    fontSize: 13,
    fontWeight: '600',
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

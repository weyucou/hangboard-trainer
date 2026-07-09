// Boulder Log tab — review and manage recorded attempts.
//
// Lists saved attempts grouped by gym + calendar day (a derived "session"),
// showing date, grade, result, duration, and per-file size, with total storage
// in the header. Tap a row to play it back (expo-video VideoView); long-press to
// delete (record + underlying file). A missing video file surfaces as an
// "unavailable" alert instead of crashing playback. Consumes the #10 store
// selectors; the Gym tab (#11) produces the content listed here.

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  Modal,
} from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import {
  useAttemptStore,
  GymAttempt,
  AttemptGroup,
  AttemptResult,
  groupAttemptsByGymAndDay,
  selectTotalSizeBytes,
} from '../../src/store/attemptStore';
import { formatBytes, videoFileExists } from '../../src/services/videoStorage';
import { formatElapsed } from '../../src/gym/attemptForm';
import { useSettingsStore } from '../../src/store/settingsStore';
import { getStrings, AppStrings } from '../../src/i18n/strings';

const LONG_PRESS_DELAY_MS = 400;

// Calendar day of a gym session, for the group header (e.g. "Mon, Jan 15, 2024").
function formatSessionDay(epochMs: number, locale: string): string {
  return new Date(epochMs).toLocaleDateString(locale, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

// Time-of-day a single attempt was recorded, for the row (e.g. "9:30 AM").
function formatAttemptTime(epochMs: number, locale: string): string {
  return new Date(epochMs).toLocaleTimeString(locale, {
    hour: 'numeric',
    minute: '2-digit',
  });
}

// Fullscreen-capable playback surface. Mounted only while a clip is selected, so
// useVideoPlayer always receives a concrete URI (and releases on unmount).
function PlaybackModal({
  uri,
  onClose,
  closeLabel,
}: {
  uri: string;
  onClose: () => void;
  closeLabel: string;
}) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = false;
    p.play();
  });
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.playerBackdrop}>
        <VideoView
          style={styles.player}
          player={player}
          contentFit="contain"
          nativeControls
        />
        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
          <Text style={styles.closeButtonText}>{closeLabel}</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

function ResultBadge({ result, s }: { result: AttemptResult; s: AppStrings }) {
  const isSend = result === 'send';
  return (
    <View style={[styles.badge, isSend ? styles.badgeSend : styles.badgeAttempt]}>
      <Text style={[styles.badgeText, isSend ? styles.badgeTextSend : styles.badgeTextAttempt]}>
        {isSend ? s.gymResultSend : s.gymResultAttempt}
      </Text>
    </View>
  );
}

function AttemptRow({
  attempt,
  locale,
  s,
  onPlay,
  onDelete,
}: {
  attempt: GymAttempt;
  locale: string;
  s: AppStrings;
  onPlay: (attempt: GymAttempt) => void;
  onDelete: (attempt: GymAttempt) => void;
}) {
  return (
    <TouchableOpacity
      style={styles.row}
      onPress={() => onPlay(attempt)}
      onLongPress={() => onDelete(attempt)}
      delayLongPress={LONG_PRESS_DELAY_MS}
      accessibilityRole="button"
    >
      <View style={styles.playIcon}>
        <Text style={styles.playIconGlyph}>▶</Text>
      </View>
      <View style={styles.rowMain}>
        <View style={styles.rowTopLine}>
          <Text style={styles.rowGrade}>{attempt.grade}</Text>
          <ResultBadge result={attempt.result} s={s} />
        </View>
        <Text style={styles.rowMeta}>
          {formatAttemptTime(attempt.recordedAt, locale)} · {formatElapsed(attempt.durationSec * 1000)}
          {' · '}
          {formatBytes(attempt.fileSizeBytes)}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

function AttemptGroupCard({
  group,
  locale,
  s,
  onPlay,
  onDelete,
}: {
  group: AttemptGroup;
  locale: string;
  s: AppStrings;
  onPlay: (attempt: GymAttempt) => void;
  onDelete: (attempt: GymAttempt) => void;
}) {
  return (
    <View style={styles.group}>
      <View style={styles.groupHeader}>
        <Text style={styles.groupGym} numberOfLines={1}>
          {group.gymName}
        </Text>
        <Text style={styles.groupCount}>{s.gymAttemptsCount(group.attempts.length)}</Text>
      </View>
      <Text style={styles.groupDay}>{formatSessionDay(group.dayStart, locale)}</Text>
      <View style={styles.groupCard}>
        {group.attempts.map((attempt, idx) => (
          <View key={attempt.id}>
            {idx > 0 && <View style={styles.rowDivider} />}
            <AttemptRow
              attempt={attempt}
              locale={locale}
              s={s}
              onPlay={onPlay}
              onDelete={onDelete}
            />
          </View>
        ))}
      </View>
    </View>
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

export default function AttemptsScreen() {
  const attempts = useAttemptStore((state) => state.attempts);
  const deleteAttempt = useAttemptStore((state) => state.deleteAttempt);
  const clearAttempts = useAttemptStore((state) => state.clearAttempts);
  const { language } = useSettingsStore();
  const s = getStrings(language);
  const locale = language === 'ja' ? 'ja-JP' : 'en-US';

  const [playingUri, setPlayingUri] = useState<string | null>(null);

  const groups = groupAttemptsByGymAndDay(attempts);
  const totalBytes = selectTotalSizeBytes(attempts);
  const hasAttempts = attempts.length > 0;

  // Verify the file still exists before opening the player so an out-of-band
  // deletion surfaces as an alert, never a crash (EARS acceptance criterion).
  const handlePlay = useCallback(
    async (attempt: GymAttempt) => {
      const exists = await videoFileExists(attempt.videoUri).catch(() => false);
      if (!exists) {
        Alert.alert(s.gymUnavailableTitle, s.gymUnavailableMessage);
        return;
      }
      setPlayingUri(attempt.videoUri);
    },
    [s]
  );

  const handleDelete = useCallback(
    (attempt: GymAttempt) => {
      Alert.alert(s.gymDeleteTitle, s.gymDeleteMessage, [
        { text: s.cancel, style: 'cancel' },
        {
          text: s.gymDelete,
          style: 'destructive',
          onPress: () => {
            // deleteAttempt removes the file first, then the record; on I/O failure
            // it keeps the record intact and rejects, so we surface an error.
            deleteAttempt(attempt.id).catch(() =>
              Alert.alert(s.gymDeleteErrorTitle, s.gymDeleteErrorMessage)
            );
          },
        },
      ]);
    },
    [s, deleteAttempt]
  );

  const handleClearAll = useCallback(() => {
    Alert.alert(s.gymClearAllTitle, s.gymClearAllMessage, [
      { text: s.cancel, style: 'cancel' },
      {
        text: s.clear,
        style: 'destructive',
        onPress: () => clearAttempts().catch(() => undefined),
      },
    ]);
  }, [s, clearAttempts]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>{s.gymLogTitle}</Text>
          {hasAttempts && (
            <TouchableOpacity onPress={handleClearAll}>
              <Text style={styles.clearText}>{s.gymClearAll}</Text>
            </TouchableOpacity>
          )}
        </View>

        {hasAttempts && (
          <>
            <View style={styles.summaryRow}>
              <SummaryItem label={s.gymRecordingsLabel} value={String(attempts.length)} />
              <SummaryItem label={s.gymStorageLabel} value={formatBytes(totalBytes)} />
            </View>
            <Text style={styles.hint}>{s.gymManageHint}</Text>
          </>
        )}

        {!hasAttempts ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>🎬</Text>
            <Text style={styles.emptyTitle}>{s.gymNoAttempts}</Text>
            <Text style={styles.emptySubtitle}>{s.gymNoAttemptsMsg}</Text>
          </View>
        ) : (
          groups.map((group) => (
            <AttemptGroupCard
              key={group.key}
              group={group}
              locale={locale}
              s={s}
              onPlay={handlePlay}
              onDelete={handleDelete}
            />
          ))
        )}
      </ScrollView>

      {playingUri && (
        <PlaybackModal
          uri={playingUri}
          onClose={() => setPlayingUri(null)}
          closeLabel={s.gymClosePlayer}
        />
      )}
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
    marginBottom: 12,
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
  hint: {
    color: '#6B7280',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 20,
  },

  // Grouped session
  group: {
    marginBottom: 22,
  },
  groupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  groupGym: {
    color: '#F9FAFB',
    fontSize: 18,
    fontWeight: '700',
    flex: 1,
    marginRight: 12,
  },
  groupCount: {
    color: '#6B7280',
    fontSize: 13,
    fontWeight: '600',
  },
  groupDay: {
    color: '#6B7280',
    fontSize: 13,
    marginTop: 2,
    marginBottom: 10,
  },
  groupCard: {
    backgroundColor: '#1F2937',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#374151',
    overflow: 'hidden',
  },

  // Attempt row
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 14,
  },
  rowDivider: {
    height: 1,
    backgroundColor: '#374151',
    marginLeft: 14,
  },
  playIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#374151',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIconGlyph: {
    color: '#F9FAFB',
    fontSize: 15,
    marginLeft: 2,
  },
  rowMain: {
    flex: 1,
  },
  rowTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 4,
  },
  rowGrade: {
    color: '#F9FAFB',
    fontSize: 17,
    fontWeight: '700',
  },
  rowMeta: {
    color: '#9CA3AF',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },

  // Result badge
  badge: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 1,
  },
  badgeSend: {
    backgroundColor: '#064E3B',
    borderColor: '#10B981',
  },
  badgeAttempt: {
    backgroundColor: '#3A2A0A',
    borderColor: '#F59E0B',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  badgeTextSend: {
    color: '#6EE7B7',
  },
  badgeTextAttempt: {
    color: '#FCD34D',
  },

  // Empty state (mirrors history.tsx)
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

  // Playback modal
  playerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  player: {
    width: '100%',
    aspectRatio: 9 / 16,
    maxHeight: '82%',
    backgroundColor: '#000000',
    borderRadius: 12,
    overflow: 'hidden',
  },
  closeButton: {
    marginTop: 24,
    paddingVertical: 12,
    paddingHorizontal: 40,
    borderRadius: 12,
    backgroundColor: '#1F2937',
    borderWidth: 1,
    borderColor: '#374151',
  },
  closeButtonText: {
    color: '#F9FAFB',
    fontSize: 16,
    fontWeight: '700',
  },
});

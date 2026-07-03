// Zustand store for gym boulder attempts.
//
// Persists metadata only (via AsyncStorage) — video binaries live on the filesystem
// and are managed through the videoStorage service. Mirrors maxHangStore.ts.

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  moveRecordingToDocuments,
  getFileSizeBytes,
  deleteVideoFile,
} from '../services/videoStorage';

export type AttemptResult = 'send' | 'attempt';

export interface GymAttempt {
  id: string;
  videoUri: string; // file:// path under documentDirectory + 'attempts/'
  fileSizeBytes: number;
  durationSec: number;
  recordedAt: number; // epoch ms — source of truth for date + session grouping
  gymName: string; // free text
  grade: string; // free text, e.g. "V4"
  result: AttemptResult;
}

// Metadata captured in the record form; the store fills in id / videoUri /
// fileSizeBytes / recordedAt when it moves the clip into the document directory.
export interface NewAttemptInput {
  tempUri: string; // cache URI of the freshly-recorded clip
  durationSec: number;
  gymName: string;
  grade: string;
  result: AttemptResult;
}

// Newest-first list, capped so recordings don't accumulate unbounded on device.
export const MAX_ATTEMPTS = 100;
const STORAGE_KEY = 'hangboard-gym-attempts';

export interface AttemptState {
  attempts: GymAttempt[];
  addAttempt: (input: NewAttemptInput) => Promise<GymAttempt>;
  deleteAttempt: (id: string) => Promise<void>;
  clearAttempts: () => Promise<void>;
}

export function createAttemptId(): string {
  return `attempt-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

// Pure cap: keep the newest `max`, return the overflow (oldest) for file cleanup.
export function capAttempts(
  attempts: GymAttempt[],
  max: number
): { kept: GymAttempt[]; evicted: GymAttempt[] } {
  if (attempts.length <= max) return { kept: attempts, evicted: [] };
  return { kept: attempts.slice(0, max), evicted: attempts.slice(max) };
}

export const useAttemptStore = create<AttemptState>()(
  persist(
    (set, get) => ({
      attempts: [],

      addAttempt: async (input) => {
        const id = createAttemptId();
        const videoUri = await moveRecordingToDocuments(input.tempUri, id);
        const fileSizeBytes = await getFileSizeBytes(videoUri);
        const attempt: GymAttempt = {
          id,
          videoUri,
          fileSizeBytes,
          durationSec: input.durationSec,
          recordedAt: Date.now(),
          gymName: input.gymName,
          grade: input.grade,
          result: input.result,
        };
        const { kept, evicted } = capAttempts(
          [attempt, ...get().attempts],
          MAX_ATTEMPTS
        );
        await Promise.all(evicted.map((a) => deleteVideoFile(a.videoUri)));
        set({ attempts: kept });
        return attempt;
      },

      // Delete the file first, then the record. If the file delete throws (a real
      // I/O error — a missing file is idempotently ignored), the record is left
      // intact and still points at an existing file: never a dangling record.
      deleteAttempt: async (id) => {
        const attempt = get().attempts.find((a) => a.id === id);
        if (!attempt) return;
        await deleteVideoFile(attempt.videoUri);
        set({ attempts: get().attempts.filter((a) => a.id !== id) });
      },

      clearAttempts: async () => {
        const { attempts } = get();
        await Promise.all(attempts.map((a) => deleteVideoFile(a.videoUri)));
        set({ attempts: [] });
      },
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      // Persist metadata only — never video binaries. `attempts` holds URIs +
      // numbers/strings; the video bytes stay on the filesystem.
      partialize: (state) => ({ attempts: state.attempts }),
    }
  )
);

// --- Derived selectors ---

export interface AttemptGroup {
  key: string; // `${gymName}__${dayKey}`
  gymName: string;
  dayKey: string; // local calendar day, YYYY-MM-DD
  dayStart: number; // epoch ms at local midnight of dayKey (for display/sorting)
  attempts: GymAttempt[];
}

function localDayKey(epochMs: number): string {
  const d = new Date(epochMs);
  const month = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

function localDayStart(epochMs: number): number {
  const d = new Date(epochMs);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

// Group attempts by gym name + calendar day of recordedAt (a derived "gym
// session"), preserving newest-first order across and within groups.
export function groupAttemptsByGymAndDay(attempts: GymAttempt[]): AttemptGroup[] {
  const groups = new Map<string, AttemptGroup>();
  for (const attempt of attempts) {
    const dayKey = localDayKey(attempt.recordedAt);
    const key = `${attempt.gymName}__${dayKey}`;
    const existing = groups.get(key);
    if (existing) {
      existing.attempts.push(attempt);
    } else {
      groups.set(key, {
        key,
        gymName: attempt.gymName,
        dayKey,
        dayStart: localDayStart(attempt.recordedAt),
        attempts: [attempt],
      });
    }
  }
  return [...groups.values()];
}

// Total on-disk size of all stored recordings.
export function selectTotalSizeBytes(attempts: GymAttempt[]): number {
  return attempts.reduce((sum, a) => sum + a.fileSizeBytes, 0);
}

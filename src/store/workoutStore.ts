// Zustand store for active workout session state
// Persists session start timestamp so timer can reconcile after backgrounding.

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WorkoutProtocol, WorkoutPhase, GripPosition } from '../data/workouts';

export interface CompletedSession {
  id: string;
  protocolId: string;
  protocolName: string;
  startedAt: number;
  completedAt: number;
  totalSets: number;
  gripPositions: GripPosition[];
  durationSec: number;
}

export interface WorkoutState {
  // Active session
  protocol: WorkoutProtocol | null;
  phase: WorkoutPhase;
  currentGripIndex: number;
  currentSet: number;
  currentRep: number;
  timerSec: number;
  sessionStartTs: number | null;
  isRunning: boolean;
  isPaused: boolean;

  // History
  completedSessions: CompletedSession[];

  // Actions
  startWorkout: (protocol: WorkoutProtocol) => void;
  pauseWorkout: () => void;
  resumeWorkout: () => void;
  stopWorkout: () => void;
  setPhase: (phase: WorkoutPhase) => void;
  setTimer: (seconds: number) => void;
  advanceRep: () => void;
  advanceSet: () => void;
  advanceGrip: () => boolean; // returns true if more grips remain
  completeSession: () => void;
  clearHistory: () => void;
}

export const useWorkoutStore = create<WorkoutState>()(
  persist(
    (set, get) => ({
      // Initial state
      protocol: null,
      phase: 'warmup',
      currentGripIndex: 0,
      currentSet: 1,
      currentRep: 1,
      timerSec: 0,
      sessionStartTs: null,
      isRunning: false,
      isPaused: false,
      completedSessions: [],

      startWorkout: (protocol) =>
        set({
          protocol,
          phase: 'warmup',
          currentGripIndex: 0,
          currentSet: 1,
          currentRep: 1,
          timerSec: protocol.warmupDurationSec,
          sessionStartTs: Date.now(),
          isRunning: true,
          isPaused: false,
        }),

      pauseWorkout: () => set({ isPaused: true }),

      resumeWorkout: () => set({ isPaused: false }),

      stopWorkout: () =>
        set({
          protocol: null,
          phase: 'warmup',
          currentGripIndex: 0,
          currentSet: 1,
          currentRep: 1,
          timerSec: 0,
          sessionStartTs: null,
          isRunning: false,
          isPaused: false,
        }),

      setPhase: (phase) => set({ phase }),

      setTimer: (seconds) => set({ timerSec: seconds }),

      advanceRep: () => {
        const { currentRep, protocol } = get();
        if (!protocol) return;
        set({ currentRep: currentRep + 1 });
      },

      advanceSet: () => {
        const { currentSet } = get();
        set({ currentSet: currentSet + 1, currentRep: 1 });
      },

      advanceGrip: () => {
        const { currentGripIndex, protocol } = get();
        if (!protocol) return false;
        const nextIndex = currentGripIndex + 1;
        if (nextIndex < protocol.gripPositions.length) {
          set({ currentGripIndex: nextIndex, currentSet: 1, currentRep: 1 });
          return true;
        }
        return false;
      },

      completeSession: () => {
        const { protocol, sessionStartTs, completedSessions } = get();
        if (!protocol || !sessionStartTs) return;

        const now = Date.now();
        const session: CompletedSession = {
          id: `session-${now}`,
          protocolId: protocol.id,
          protocolName: protocol.name,
          startedAt: sessionStartTs,
          completedAt: now,
          totalSets: protocol.setsPerGrip * protocol.gripPositions.length,
          gripPositions: protocol.gripPositions,
          durationSec: Math.round((now - sessionStartTs) / 1000),
        };

        set({
          completedSessions: [session, ...completedSessions].slice(0, 50), // keep last 50
          isRunning: false,
          phase: 'complete',
        });
      },

      clearHistory: () => set({ completedSessions: [] }),
    }),
    {
      name: 'hangboard-workout',
      storage: createJSONStorage(() => AsyncStorage),
      // Only persist history — live session state is reset on start
      partialize: (state) => ({ completedSessions: state.completedSessions }),
    }
  )
);

// Computed selectors
export const selectCurrentGrip = (state: WorkoutState) => {
  if (!state.protocol) return null;
  return state.protocol.gripPositions[state.currentGripIndex] ?? null;
};

export const selectTotalSets = (state: WorkoutState) => {
  if (!state.protocol) return 0;
  return state.protocol.setsPerGrip;
};

export const selectCompletionPct = (state: WorkoutState) => {
  if (!state.protocol || !state.sessionStartTs) return 0;
  const elapsed = (Date.now() - state.sessionStartTs) / 1000;
  const estimated = state.protocol.totalDurationEstimateMin * 60;
  return Math.min(100, Math.round((elapsed / estimated) * 100));
};

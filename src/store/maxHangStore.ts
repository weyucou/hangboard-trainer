// Zustand store for max hang time records — tracking finger endurance progress

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GripPosition } from '../data/workouts';

export interface MaxHangRecord {
  id: string;
  gripPosition: GripPosition;
  durationSec: number;
  recordedAt: number;
}

export interface MaxHangState {
  records: MaxHangRecord[];
  addRecord: (grip: GripPosition, durationSec: number) => void;
  deleteRecord: (id: string) => void;
  clearRecords: () => void;
}

export const useMaxHangStore = create<MaxHangState>()(
  persist(
    (set, get) => ({
      records: [],

      addRecord: (grip, durationSec) => {
        const record: MaxHangRecord = {
          id: `mh-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
          gripPosition: grip,
          durationSec,
          recordedAt: Date.now(),
        };
        set({ records: [record, ...get().records].slice(0, 200) });
      },

      deleteRecord: (id) =>
        set({ records: get().records.filter((r) => r.id !== id) }),

      clearRecords: () => set({ records: [] }),
    }),
    {
      name: 'hangboard-max-hang',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

// Selectors

export const selectPersonalBestForGrip = (
  records: MaxHangRecord[],
  grip: GripPosition
): MaxHangRecord | null => {
  const forGrip = records.filter((r) => r.gripPosition === grip);
  if (forGrip.length === 0) return null;
  return forGrip.reduce((best, r) => (r.durationSec > best.durationSec ? r : best));
};

export const selectRecentForGrip = (
  records: MaxHangRecord[],
  grip: GripPosition,
  limit = 20
): MaxHangRecord[] =>
  records.filter((r) => r.gripPosition === grip).slice(0, limit);

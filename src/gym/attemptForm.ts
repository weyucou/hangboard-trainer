// Pure logic for the gym record metadata form.
//
// Kept free of React / native imports so the record timer formatting and the
// Save-input construction can be unit tested in isolation. Types are imported
// type-only so this module never pulls the store's native dependencies at runtime.

import type { AttemptResult, NewAttemptInput } from '../store/attemptStore';

export interface AttemptFormValues {
  gymName: string;
  grade: string;
  result: AttemptResult;
}

// The freshly-recorded clip awaiting metadata, handed to the form after stop.
export interface PendingRecording {
  tempUri: string;
  durationSec: number;
}

// Format an elapsed recording duration (ms) as M:SS for the on-screen timer.
export function formatElapsed(elapsedMs: number): string {
  const totalSec = Math.max(0, Math.floor(elapsedMs / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

// Save is enabled only once both gym name and grade carry non-whitespace text.
export function isAttemptFormValid(values: AttemptFormValues): boolean {
  return values.gymName.trim().length > 0 && values.grade.trim().length > 0;
}

// Build the store's Save input from raw form values + the pending recording,
// trimming the free-text fields so stored metadata has no surrounding whitespace.
export function buildAttemptInput(
  values: AttemptFormValues,
  recording: PendingRecording
): NewAttemptInput {
  return {
    tempUri: recording.tempUri,
    durationSec: recording.durationSec,
    gymName: values.gymName.trim(),
    grade: values.grade.trim(),
    result: values.result,
  };
}

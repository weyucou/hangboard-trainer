// Filesystem helpers for gym-attempt recordings.
//
// Video binaries live under the app document directory; the attemptStore persists
// only their URIs + metadata (AsyncStorage is not for binary blobs).
//
// Uses the expo-file-system *legacy* function API (documentDirectory / moveAsync /
// deleteAsync / getInfoAsync). In SDK 56 the package default export is the new
// File/Directory class API; the legacy API is imported explicitly here and matches
// the #7 design (idempotent delete, move-to-documents). Migrating to the new API is
// a deferred follow-up.

import * as FileSystem from 'expo-file-system/legacy';

const ATTEMPTS_DIR = `${FileSystem.documentDirectory}attempts/`;
const VIDEO_EXTENSION = 'mov';

const BYTE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB'] as const;
const BYTES_PER_UNIT = 1024;

// On-disk destination URI for an attempt's video.
export function attemptVideoUri(attemptId: string): string {
  return `${ATTEMPTS_DIR}${attemptId}.${VIDEO_EXTENSION}`;
}

// Ensure the attempts/ directory exists before writing into it.
async function ensureAttemptsDir(): Promise<void> {
  const info = await FileSystem.getInfoAsync(ATTEMPTS_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(ATTEMPTS_DIR, { intermediates: true });
  }
}

// Move a freshly-recorded temp clip into the document directory so it survives
// cache eviction. Returns the persisted file:// URI.
export async function moveRecordingToDocuments(
  tempUri: string,
  attemptId: string
): Promise<string> {
  await ensureAttemptsDir();
  const to = attemptVideoUri(attemptId);
  await FileSystem.moveAsync({ from: tempUri, to });
  return to;
}

// Delete a video file. Idempotent — a missing file is not an error, so callers
// never fail on an already-removed recording.
export async function deleteVideoFile(uri: string): Promise<void> {
  await FileSystem.deleteAsync(uri, { idempotent: true });
}

// Whether a stored recording still exists on disk. Playback checks this before
// opening the player so a file removed out-of-band surfaces as "unavailable"
// rather than a crash.
export async function videoFileExists(uri: string): Promise<boolean> {
  const info = await FileSystem.getInfoAsync(uri);
  return info.exists;
}

// Size of a stored video in bytes (0 if the file is missing).
export async function getFileSizeBytes(uri: string): Promise<number> {
  const info = await FileSystem.getInfoAsync(uri);
  return info.exists ? info.size : 0;
}

// Human-readable byte size, e.g. 1536 -> "1.5 KB".
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const unitIndex = Math.min(
    Math.floor(Math.log(bytes) / Math.log(BYTES_PER_UNIT)),
    BYTE_UNITS.length - 1
  );
  if (unitIndex === 0) return `${bytes} B`;
  const value = bytes / BYTES_PER_UNIT ** unitIndex;
  return `${value.toFixed(1)} ${BYTE_UNITS[unitIndex]}`;
}

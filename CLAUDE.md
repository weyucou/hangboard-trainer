## Project Overview

`weyucou/hangboard-trainer` is an evidence-based finger-strength hangboard training app for Android and iOS, built with Expo / React Native, with real-time voice guidance. It also carries the gym bouldering **video-record** feature (`#7`).

See README.md for setup. Related: `weyucou/kadaiko-climbinggym-tracker` (the bouldering session tracker split out of this project) and `weyucou/cookiecutter-expo-app` (the org Expo template).

## Build & Test Constraints

- **A dev build is required** — the `expo-camera` config plugin adds native camera and microphone permissions, so the app is not runnable in stock Expo Go.
- **`.npmrc` sets `legacy-peer-deps=true`** and must stay: Expo pins `react` to an exact version while some transitive web-only deps resolve one patch ahead, tripping npm's strict peer check. Removing it breaks `npm install` / `npm ci`.
- Tests use `jest-expo`; run them with `npm test`.

## Gym Video-Record Integration Contract

Issue `#7` was delivered as three sub-issues; `#10` (PR #13) shipped the pure-logic foundation the UI sub-issues consume, `#11` (PR #14) the Gym tab record flow, `#12` (PR #15) the Boulder Log tab. Anything touching this feature must go through the store, not the filesystem:

- **`useAttemptStore` (`src/store/attemptStore.ts`)** is the single write path. `addAttempt({ tempUri, durationSec, gymName, grade, result })` generates the id, moves the clip via `videoStorage`, records `fileSizeBytes`, applies the 100-item oldest-first cap (deleting evicted files) and returns the `GymAttempt`. `deleteAttempt(id)` deletes the **file first** and propagates on failure so the UI can surface an error — it never leaves a dangling record. `clearAttempts()` deletes all files. Selectors: `groupAttemptsByGymAndDay`, `selectTotalSizeBytes`.
- **The discard flow does NOT touch the store** — call `videoStorage.deleteVideoFile(tempUri)` directly.
- **`src/services/videoStorage.ts` imports `expo-file-system/legacy`.** In SDK 56 the default export is the new `File`/`Directory` API; the function API moved to `/legacy`. `formatBytes` and `videoFileExists` live here (the latter backs the EARS missing-file check — alert, never crash).
- **Playback uses `expo-video`** (`VideoView` / `useVideoPlayer`), not the deprecated `expo-av` `Video`. This version (~56.1.4) has **no `allowsFullscreen` prop** — fullscreen is controlled via `fullscreenOptions.enable` (default true).
- Pure form logic lives in `src/gym/attemptForm.ts` (`formatElapsed`, `isAttemptFormValid`, `buildAttemptInput`) and is unit-tested independently of the screen.

State stores follow the `maxHangStore.ts` pattern: Zustand with `persist` over AsyncStorage.

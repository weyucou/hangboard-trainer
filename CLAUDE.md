# CLAUDE.md

Project context for `weyucou/hangboard-trainer`. Org-wide conventions come from `~/.claude/CLAUDE.md` and the sops skills.

## Project Overview

An evidence-based finger-strength hangboard training app for Android and iOS, built with Expo / React Native, with real-time voice guidance. It also carries a gym bouldering video-record feature (`Gym` and `Log` tabs).

See `README.md` for setup. Related: `weyucou/kadaiko-climbinggym-tracker` (bouldering session tracker) and `weyucou/cookiecutter-expo-app` (org Expo template).

## How to Verify

```bash
npm ci
npm test                                            # jest-expo
npx tsc --noEmit
npx expo export --platform android                  # bundle check
npx expo prebuild --no-install --platform android   # native config check; run in a scratch clone
```

On every PR, CI (`.github/workflows/ci.yml`) runs all of these except `prebuild`, plus a gitleaks secret scan; run `prebuild` locally. `npm test` and `tsc` do not exercise bundling or native config. `prebuild` writes `android/` and rewrites `package.json`, neither of which belongs in a commit.

## Build Constraints

- **Store-distributed Expo Go does not run SDK 56** ([changelog](https://expo.dev/changelog/sdk-56)). Run on a device with a native build (`npx expo run:android`) or an SDK 56 Expo Go installed outside the stores (the changelog lists how, per platform). The `expo-camera` permission strings in `app.json` apply only to native builds.
- **`.npmrc` sets `legacy-peer-deps=true`**, and `package-lock.json` was generated with it: `npm ci` fails without it. It also means npm does not install peer dependencies, so add required peers to `package.json` explicitly.

## Gym Video-Record Integration Contract

Changes to saved attempts go through the store:

- **`useAttemptStore` (`src/store/attemptStore.ts`)** is the single write path. `addAttempt({ tempUri, durationSec, gymName, grade, result })` generates the id, moves the clip via `videoStorage`, records `fileSizeBytes`, applies the 100-item oldest-first cap (deleting evicted files) and returns the `GymAttempt`. `deleteAttempt(id)` deletes the **file first** and propagates on failure so the UI can surface an error, which avoids dangling records. `clearAttempts()` deletes all files. Selectors: `groupAttemptsByGymAndDay`, `selectTotalSizeBytes`.
- **Discarding an unsaved clip bypasses the store**: call `deleteVideoFile(tempUri)` from `videoStorage` directly.
- **`src/services/videoStorage.ts` imports `expo-file-system/legacy`.** The package's default export is the `File`/`Directory` API; the function API is under `/legacy`. `formatBytes` and `videoFileExists` live here (the latter backs the missing-file check before playback: alert, never crash).
- **Playback uses `expo-video`** (`VideoView` / `useVideoPlayer`), not `expo-av`. `expo-video` 56.1 has no `allowsFullscreen` prop; fullscreen is controlled by `fullscreenOptions.enable` (default true).
- Pure form logic lives in `src/gym/attemptForm.ts` (`formatElapsed`, `isAttemptFormValid`, `buildAttemptInput`) and is unit-tested apart from the screen.

Persisted stores follow the `maxHangStore.ts` pattern: Zustand `persist` over AsyncStorage.

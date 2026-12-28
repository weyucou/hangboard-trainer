// Voice coaching service using expo-speech
// Note: expo-speech does not override iOS silent mode.
// For production, consider pre-recorded audio clips via expo-audio for guaranteed silent-mode delivery.

import * as Speech from 'expo-speech';

const MAX_SPEECH_CHUNK = 300; // chars; expo-speech silently truncates beyond platform limit

function chunkText(text: string): string[] {
  if (text.length <= MAX_SPEECH_CHUNK) return [text];
  const chunks: string[] = [];
  let current = text;
  while (current.length > MAX_SPEECH_CHUNK) {
    const cutAt = current.lastIndexOf(' ', MAX_SPEECH_CHUNK);
    const boundary = cutAt > 0 ? cutAt : MAX_SPEECH_CHUNK;
    chunks.push(current.slice(0, boundary));
    current = current.slice(boundary).trimStart();
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}

export async function speak(text: string, language = 'en-US', onDone?: () => void): Promise<void> {
  const isSpeaking = await Speech.isSpeakingAsync();
  if (isSpeaking) {
    await Speech.stop();
  }

  const chunks = chunkText(text);

  const speakChunk = (index: number): void => {
    if (index >= chunks.length) {
      onDone?.();
      return;
    }
    Speech.speak(chunks[index], {
      language: language,
      pitch: 1.0,
      rate: 0.85,
      onDone: () => speakChunk(index + 1),
      onError: () => {
        // Fail silently — voice is enhancement, not core functionality
        onDone?.();
      },
    });
  };

  speakChunk(0);
}

export async function stopSpeaking(): Promise<void> {
  const isSpeaking = await Speech.isSpeakingAsync();
  if (isSpeaking) {
    await Speech.stop();
  }
}

export const PHASE_CUES = {
  warmup: [
    'Begin your warm up. Light movement and progressive hangs.',
    'Warm up your fingers gradually. Start easy.',
    'Get your blood flowing before the working sets.',
  ],
  hangStart: [
    'Hang now.',
    'Begin hanging.',
    'Engage the edge. Hang.',
    'Go. Full engagement.',
  ],
  hangMid: [
    'Hold. Stay strong.',
    'Keep hanging. Body tension.',
    'Midpoint. Maintain your grip.',
  ],
  restStart: [
    'Rest.',
    'Rest now.',
    'Take your rest.',
    'Rest. Shake out your forearms.',
  ],
  setComplete: [
    'Set complete. Rest fully.',
    'Good set. Take your recovery.',
    'Set done. Full rest now.',
  ],
  countdown3: 'Three.',
  countdown2: 'Two.',
  countdown1: 'One.',
  sessionComplete: [
    'Session complete. Outstanding work.',
    'Workout done. Great effort today.',
    'All sets complete. Excellent session.',
  ],
  nextGrip: (gripLabel: string) => `Next grip position: ${gripLabel}.`,
  setNumber: (current: number, total: number) => `Set ${current} of ${total}.`,
  repNumber: (current: number, total: number) => `Rep ${current} of ${total}.`,
};

export function randomCue(cues: string[]): string {
  return cues[Math.floor(Math.random() * cues.length)];
}

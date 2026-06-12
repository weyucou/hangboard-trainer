// AI coaching service using Anthropic API (claude-fable-5)
// API key loaded from EXPO_PUBLIC_ANTHROPIC_API_KEY environment variable.
// Falls back to pre-written cues when key is missing — never crashes.

import Anthropic from '@anthropic-ai/sdk';
import { WorkoutPhase, WorkoutProtocol, GripPosition, GRIP_CONFIGS } from '../data/workouts';

const API_KEY = process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY;

let anthropicClient: Anthropic | null = null;

function getClient(): Anthropic | null {
  if (!API_KEY) return null;
  if (!anthropicClient) {
    anthropicClient = new Anthropic({ apiKey: API_KEY, dangerouslyAllowBrowser: true });
  }
  return anthropicClient;
}

export interface CoachingContext {
  protocol: WorkoutProtocol;
  phase: WorkoutPhase;
  currentSet: number;
  totalSets: number;
  currentRep: number;
  totalReps: number;
  currentGrip: GripPosition;
  sessionElapsedSec: number;
  completionPct: number;
  language: 'en' | 'ja';
}

// Fallback cues when API key is not available
const FALLBACK_CUES: Record<WorkoutPhase, string[]> = {
  warmup: [
    'Warm up carefully. Start with light hangs and progress gradually.',
    'Take your time warming up. Your tendons need blood flow.',
    'Three to four progressive warm-up hangs before working sets.',
  ],
  hang: [
    'Engage your core and shoulder blades. Pull them down and back.',
    'Body tension throughout the hang. Stay controlled.',
    'Breathe steadily. Stay calm and focused.',
    'Lock off your shoulders. Full body engagement.',
  ],
  rest: [
    'Shake out your forearms. Let the blood flow back.',
    'Relax your hands. Breathe deeply.',
    'Rest fully. Your next hang will be stronger for it.',
  ],
  'set-rest': [
    'Great set. Take your full recovery between sets.',
    'Set complete. Rest properly before the next one.',
    'Full rest now. Your tendons are adapting.',
  ],
  complete: [
    'Session complete. Excellent work today.',
    'Workout done. Remember to stretch gently.',
    'All sets done. Hydrate and rest your hands.',
  ],
};

function getFallbackCue(phase: WorkoutPhase): string {
  const cues = FALLBACK_CUES[phase];
  return cues[Math.floor(Math.random() * cues.length)];
}

export async function getCoachingCue(context: CoachingContext): Promise<string> {
  const client = getClient();

  if (!client) {
    return getFallbackCue(context.phase);
  }

  const gripConfig = GRIP_CONFIGS[context.currentGrip];
  const phaseLabels: Record<WorkoutPhase, string> = {
    warmup: 'warm-up',
    hang: 'hanging on the edge',
    rest: 'resting between reps',
    'set-rest': 'resting between sets',
    complete: 'session complete',
  };

  const prompt = `You are a professional fingerboard/hangboard climbing coach. Give a brief, actionable coaching cue (1-2 short sentences maximum) for this moment in a training session.

Context:
- Protocol: ${context.protocol.name}
- Current phase: ${phaseLabels[context.phase]}
- Grip position: ${gripConfig.label} on ${gripConfig.edgeSizeMm}mm edge
- Set ${context.currentSet} of ${context.totalSets}, Rep ${context.currentRep} of ${context.totalReps}
- Session ${Math.round(context.completionPct)}% complete

Respond with ONLY the coaching cue — no preamble, no labels, no punctuation other than sentence-ending periods.
The cue will be spoken aloud via text-to-speech, so it must sound natural when spoken.
Keep it motivating, technical, and specific to the current phase.
- Response language: ${context.language === 'ja' ? 'Japanese (日本語)' : 'English'}`;

  try {
    const message = await client.messages.create({
      model: 'claude-fable-5',
      max_tokens: 80,
      messages: [{ role: 'user', content: prompt }],
    });

    const content = message.content[0];
    if (content.type === 'text' && content.text.trim()) {
      return content.text.trim();
    }
    return getFallbackCue(context.phase);
  } catch {
    // Fail silently — coaching is enhancement, not core functionality
    return getFallbackCue(context.phase);
  }
}

export function isAIEnabled(): boolean {
  return Boolean(API_KEY);
}

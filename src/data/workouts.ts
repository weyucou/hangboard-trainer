// Evidence-based hangboard training protocols
// Sources: López-Rivera & González-Badillo (2019), Frontiers in Sports (2022), Gilmore et al. (2024)

export type GripPosition =
  | 'half-crimp'
  | 'open-hand'
  | 'three-finger-drag'
  | 'full-crimp'
  | 'pinch'
  | 'two-finger-pocket';

export type WorkoutPhase = 'warmup' | 'hang' | 'rest' | 'set-rest' | 'complete';

export interface GripConfig {
  name: GripPosition;
  label: string;
  edgeSizeMm: number;
  description: string;
}

export interface ProtocolSet {
  gripPosition: GripPosition;
  edgeSizeMm: number;
  addedWeightKg?: number;
}

export interface WorkoutProtocol {
  id: string;
  name: string;
  description: string;
  goal: string;
  researchBasis: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  hangDurationSec: number;
  restBetweenRepsSec: number;
  repsPerSet: number;
  interSetRestSec: number;
  setsPerGrip: number;
  gripPositions: GripPosition[];
  intensityTargetPct: number;
  edgeSizeMm: number;
  totalDurationEstimateMin: number;
  warmupDurationSec: number;
  cooldownCue: string;
  phaseInstructions: Record<WorkoutPhase, string>;
}

export const GRIP_CONFIGS: Record<GripPosition, GripConfig> = {
  'half-crimp': {
    name: 'half-crimp',
    label: 'Half Crimp',
    edgeSizeMm: 20,
    description: 'DIP joint at ~90°, no thumb wrap. Safest for hangboard training.',
  },
  'open-hand': {
    name: 'open-hand',
    label: 'Open Hand',
    edgeSizeMm: 20,
    description: 'Fingers flat, distal phalange hooked. Lowest injury risk.',
  },
  'three-finger-drag': {
    name: 'three-finger-drag',
    label: 'Three Finger Drag',
    edgeSizeMm: 25,
    description: 'Index, middle, ring fingers draped over edge. Very safe.',
  },
  'full-crimp': {
    name: 'full-crimp',
    label: 'Full Crimp',
    edgeSizeMm: 18,
    description: 'DIP hyperextended, thumb wrapped. High A2 pulley injury risk — use sparingly.',
  },
  pinch: {
    name: 'pinch',
    label: 'Pinch',
    edgeSizeMm: 35,
    description: 'Thumb opposed to fingers on pinch hold.',
  },
  'two-finger-pocket': {
    name: 'two-finger-pocket',
    label: 'Two Finger Pocket',
    edgeSizeMm: 15,
    description: 'Middle + ring fingers in pocket. Advanced only.',
  },
};

// Protocol 1: 7/3 Repeaters (IntHangs)
// Source: López-Rivera & González-Badillo (2019) — 45% endurance improvement over 8 weeks
// Best for: Strength-endurance, grip stamina, all levels
const REPEATERS_7_3: WorkoutProtocol = {
  id: 'repeaters-7-3',
  name: '7/3 Repeaters',
  description: '7 seconds hang, 3 seconds rest × 6 reps per set. Classic endurance builder.',
  goal: 'Strength-endurance and grip stamina',
  researchBasis:
    'López-Rivera & González-Badillo (2019): 45% endurance gain after 8 weeks. Anderson Brothers (2015): +21.5% strength after 4 weeks.',
  difficulty: 'intermediate',
  hangDurationSec: 7,
  restBetweenRepsSec: 3,
  repsPerSet: 6,
  interSetRestSec: 120,
  setsPerGrip: 3,
  gripPositions: ['half-crimp', 'open-hand', 'three-finger-drag'],
  intensityTargetPct: 70,
  edgeSizeMm: 20,
  totalDurationEstimateMin: 25,
  warmupDurationSec: 300,
  cooldownCue: 'Shake out your forearms and stretch your fingers gently for 2 minutes.',
  phaseInstructions: {
    warmup: 'Warm up with light movement and 3-4 progressive hangs at 50-90% of working load.',
    hang: 'Hang with control. Engage your shoulder blades — pull them down and back.',
    rest: 'Rest briefly. Stay focused, keep your grip position in mind.',
    'set-rest': 'Set complete. Rest fully and shake out your forearms. Stay relaxed.',
    complete: 'Session complete. Excellent work. Stretch and hydrate.',
  },
};

// Protocol 2: Max Hangs — Maximum Added Weight (MAW)
// Source: Eva López — Up to 28% finger strength improvement over 8-week MAW+MED cycle
// Best for: Maximum strength, intermediate to advanced
const MAX_HANGS_MAW: WorkoutProtocol = {
  id: 'max-hangs-maw',
  name: 'Max Hangs',
  description:
    '10 second maximum effort hangs, 3 minute rest between hangs. Pure strength focus.',
  goal: 'Maximum finger strength via neural adaptation and structural loading',
  researchBasis:
    'Eva López PhD research: up to 28% strength improvement per 8-week MAW+MED cycle. F100 intensity group: +14.3% strength (Frontiers 2022).',
  difficulty: 'advanced',
  hangDurationSec: 10,
  restBetweenRepsSec: 180,
  repsPerSet: 5,
  interSetRestSec: 300,
  setsPerGrip: 1,
  gripPositions: ['half-crimp', 'open-hand'],
  intensityTargetPct: 90,
  edgeSizeMm: 18,
  totalDurationEstimateMin: 35,
  warmupDurationSec: 480,
  cooldownCue:
    'Tendons need recovery. Avoid climbing hard for 24 hours. Gentle finger stretches only.',
  phaseInstructions: {
    warmup:
      'Critical warm-up for max hangs. Complete 4 progressive sets at 50%, 65%, 80%, 90% before working sets.',
    hang: 'Maximum effort. Full body tension. Leave 1-3 seconds of margin — do not hang to failure.',
    rest: 'Full recovery. 3 minutes minimum. Walk around, stay warm.',
    'set-rest': 'Set complete. Take your full 5 minute rest. Tendons need it.',
    complete: 'Session complete. Your tendons are loaded — no heavy climbing today.',
  },
};

// Protocol 3: Minimum Edge Training (MED)
// Source: Eva López — Minimum Edge Depth (MED) protocol
// Best for: Translating hangboard strength to rock, intermediate to advanced
const MIN_EDGE: WorkoutProtocol = {
  id: 'min-edge',
  name: 'Minimum Edge',
  description:
    'Hang on the smallest edge you can hold for 10 seconds. Progress by reducing edge size.',
  goal: 'Finger strength with direct climbing specificity',
  researchBasis:
    'Eva López MED protocol: target 75-103% MVC-7. When you exceed target duration by 5+ sec, reduce edge by 1-2mm.',
  difficulty: 'advanced',
  hangDurationSec: 10,
  restBetweenRepsSec: 300,
  repsPerSet: 5,
  interSetRestSec: 480,
  setsPerGrip: 1,
  gripPositions: ['half-crimp'],
  intensityTargetPct: 85,
  edgeSizeMm: 14,
  totalDurationEstimateMin: 40,
  warmupDurationSec: 600,
  cooldownCue: 'Note which edge you used today. Progress by 1-2mm reduction when sets feel easy.',
  phaseInstructions: {
    warmup:
      'Extended warm-up required. Start on large holds, progressively use smaller edges. 10 minutes minimum.',
    hang: 'Stay on the edge — you have 10 seconds. Maintain body tension throughout.',
    rest: 'Full recovery. 5 minutes minimum between hangs on small edges.',
    'set-rest': 'Set complete. Note how it felt. Ready for next grip position.',
    complete: 'Session done. Record your edge size and subjective difficulty for progression tracking.',
  },
};

// Protocol 4: Density Hangs (Dr. Tyler Nelson)
// Best for: Tendon health, injury prevention, beginners, return from injury
const DENSITY_HANGS: WorkoutProtocol = {
  id: 'density-hangs',
  name: 'Density Hangs',
  description: '20-40 second hangs at 75% intensity. Tendon health and aerobic endurance focus.',
  goal: 'Tendon conditioning, collagen remodeling, injury prevention',
  researchBasis:
    'Dr. Tyler Nelson Density Hangs protocol: 55-85% MVC, 20-40s duration. Safest loading approach for tissue adaptation.',
  difficulty: 'beginner',
  hangDurationSec: 20,
  restBetweenRepsSec: 15,
  repsPerSet: 2,
  interSetRestSec: 180,
  setsPerGrip: 3,
  gripPositions: ['open-hand', 'three-finger-drag', 'half-crimp'],
  intensityTargetPct: 75,
  edgeSizeMm: 25,
  totalDurationEstimateMin: 30,
  warmupDurationSec: 300,
  cooldownCue: 'Great session. Density hangs are ideal for tendon health. Keep frequency at 2x/week.',
  phaseInstructions: {
    warmup: 'Light warm-up. This is a recovery-friendly protocol — still warm up properly.',
    hang: 'Moderate effort — around 75% of your max. Sustainable and controlled.',
    rest: 'Brief rest. You should feel mild fatigue but not failure.',
    'set-rest': 'Set complete. Rest fully between grip positions.',
    complete: 'Session complete. This is your safest training option — great for consistency.',
  },
};

export const WORKOUT_PROTOCOLS: WorkoutProtocol[] = [
  REPEATERS_7_3,
  MAX_HANGS_MAW,
  MIN_EDGE,
  DENSITY_HANGS,
];

export const getProtocolById = (id: string): WorkoutProtocol | undefined =>
  WORKOUT_PROTOCOLS.find((p) => p.id === id);

export const formatDuration = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs}s`;
  if (secs === 0) return `${mins}m`;
  return `${mins}m ${secs}s`;
};

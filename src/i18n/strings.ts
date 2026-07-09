// Internationalization strings for EN and JA

export type Language = 'en' | 'ja';

export interface PhaseCues {
  warmup: string[];
  hangStart: string[];
  hangMid: string[];
  restStart: string[];
  setComplete: string[];
  countdown3: string;
  countdown2: string;
  countdown1: string;
  sessionComplete: string[];
  nextGrip: (gripLabel: string) => string;
  setNumber: (current: number, total: number) => string;
  repNumber: (current: number, total: number) => string;
}

export interface AppStrings {
  appTitle: string;
  appSubtitle: string;
  chooseProtocol: string;
  researchSources: string;
  researchFooter: string;
  sessionInProgress: string;
  sessionInProgressMsg: string;
  cancel: string;
  goToTraining: string;
  history: string;
  clear: string;
  sessions: string;
  totalTime: string;
  noSessions: string;
  noSessionsMsg: string;
  sets: string;
  grips: string;
  clearHistory: string;
  clearHistoryMsg: string;
  noActiveWorkout: string;
  noActiveWorkoutMsg: string;
  chooseWorkout: string;
  stopWorkout: string;
  stopWorkoutMsg: string;
  stop: string;
  pause: string;
  resume: string;
  paused: string;
  sessionComplete: string;
  viewHistory: string;
  setOf: (current: number, total: number) => string;
  repOf: (current: number, total: number) => string;
  gripOf: (current: number, total: number) => string;
  difficulty: Record<'beginner' | 'intermediate' | 'advanced', string>;
  ttsLang: string;
  phaseCues: PhaseCues;
  maxHangTitle: string;
  maxHangSubtitle: string;
  maxHangSelectGrip: string;
  maxHangPersonalBest: string;
  maxHangStartHang: string;
  maxHangRelease: string;
  maxHangLastAttempts: string;
  maxHangNoAttempts: string;
  maxHangNoAttemptsMsg: string;
  maxHangClearHistory: string;
  maxHangClearHistoryMsg: string;
  maxHangSeconds: (sec: number) => string;
  maxHangNewPB: string;
  // Gym record flow
  gymTitle: string;
  gymSubtitle: string;
  gymRecord: string;
  gymStop: string;
  gymFlipCamera: string;
  gymCameraStarting: string;
  gymPermissionTitle: string;
  gymPermissionMessage: string;
  gymGrantPermission: string;
  gymOpenSettings: string;
  gymFormTitle: string;
  gymNameLabel: string;
  gymNamePlaceholder: string;
  gymGradeLabel: string;
  gymGradePlaceholder: string;
  gymResultLabel: string;
  gymResultSend: string;
  gymResultAttempt: string;
  gymSave: string;
  gymSaving: string;
  gymDiscard: string;
  gymDiscardTitle: string;
  gymDiscardMessage: string;
  gymSaveErrorTitle: string;
  gymSaveErrorMessage: string;
  // Gym attempts list / playback
  gymLogTitle: string;
  gymRecordingsLabel: string;
  gymStorageLabel: string;
  gymManageHint: string;
  gymNoAttempts: string;
  gymNoAttemptsMsg: string;
  gymAttemptsCount: (count: number) => string;
  gymClearAll: string;
  gymClearAllTitle: string;
  gymClearAllMessage: string;
  gymDelete: string;
  gymDeleteTitle: string;
  gymDeleteMessage: string;
  gymDeleteErrorTitle: string;
  gymDeleteErrorMessage: string;
  gymUnavailableTitle: string;
  gymUnavailableMessage: string;
  gymClosePlayer: string;
}

const en: AppStrings = {
  appTitle: 'Hangboard Trainer',
  appSubtitle: 'Evidence-based finger strength training',
  chooseProtocol: 'Choose Your Protocol',
  researchSources:
    'Based on research by Eva López-Rivera, Lattice Training, and peer-reviewed sport science.',
  researchFooter:
    'Research sources: López-Rivera & González-Badillo (2019), Frontiers in Sports (2022), Gilmore et al. (2024)',
  sessionInProgress: 'Session In Progress',
  sessionInProgressMsg:
    'A workout is already running. Stop it first before starting a new one.',
  cancel: 'Cancel',
  goToTraining: 'Go to Training',
  history: 'History',
  clear: 'Clear',
  sessions: 'Sessions',
  totalTime: 'Total Time',
  noSessions: 'No Sessions Yet',
  noSessionsMsg: 'Complete a workout to see your session history here.',
  sets: 'Sets',
  grips: 'Grips',
  clearHistory: 'Clear History',
  clearHistoryMsg: 'Delete all session records? This cannot be undone.',
  noActiveWorkout: 'No Active Workout',
  noActiveWorkoutMsg: 'Select a protocol from the Workouts tab to begin.',
  chooseWorkout: 'Choose Workout',
  stopWorkout: 'Stop Workout',
  stopWorkoutMsg: 'Are you sure you want to end this session?',
  stop: 'STOP',
  pause: 'PAUSE',
  resume: 'RESUME',
  paused: 'PAUSED',
  sessionComplete: 'Session Complete!',
  viewHistory: 'View History',
  setOf: (c, t) => `Set of ${t}`,
  repOf: (c, t) => `Rep of ${t}`,
  gripOf: (c, t) => `Grip of ${t}`,
  difficulty: {
    beginner: 'BEGINNER',
    intermediate: 'INTERMEDIATE',
    advanced: 'ADVANCED',
  },
  ttsLang: 'en-US',
  maxHangTitle: 'Max Hang Test',
  maxHangSubtitle: 'Measure your maximum hang duration to track finger strength progress',
  maxHangSelectGrip: 'Select Grip Position',
  maxHangPersonalBest: 'Personal Best',
  maxHangStartHang: 'START HANG',
  maxHangRelease: 'RELEASE',
  maxHangLastAttempts: 'Recent Attempts',
  maxHangNoAttempts: 'No attempts yet',
  maxHangNoAttemptsMsg: 'Select a grip and start hanging to record your first attempt.',
  maxHangClearHistory: 'Clear Hang History',
  maxHangClearHistoryMsg: 'Delete all max hang records? This cannot be undone.',
  maxHangSeconds: (sec) => `${sec}s`,
  maxHangNewPB: 'New Personal Best!',
  gymTitle: 'Record Attempt',
  gymSubtitle: 'Film your boulder attempt and log the result',
  gymRecord: 'RECORD',
  gymStop: 'STOP',
  gymFlipCamera: 'Flip camera',
  gymCameraStarting: 'Starting camera…',
  gymPermissionTitle: 'Camera & Microphone Access',
  gymPermissionMessage:
    'Recording boulder attempts needs camera and microphone access. Enable both to start recording.',
  gymGrantPermission: 'Grant Permission',
  gymOpenSettings: 'Open Settings',
  gymFormTitle: 'Save Attempt',
  gymNameLabel: 'Gym',
  gymNamePlaceholder: 'e.g. Boulder Project',
  gymGradeLabel: 'Grade',
  gymGradePlaceholder: 'e.g. V4',
  gymResultLabel: 'Result',
  gymResultSend: 'Send',
  gymResultAttempt: 'Attempt',
  gymSave: 'Save',
  gymSaving: 'Saving…',
  gymDiscard: 'Discard',
  gymDiscardTitle: 'Discard Recording',
  gymDiscardMessage: 'Delete this recording? It will not be saved.',
  gymSaveErrorTitle: 'Save Failed',
  gymSaveErrorMessage: 'Could not save the recording. Please try again.',
  gymLogTitle: 'Boulder Log',
  gymRecordingsLabel: 'Recordings',
  gymStorageLabel: 'Storage',
  gymManageHint: 'Tap a recording to play · long-press to delete',
  gymNoAttempts: 'No Recordings Yet',
  gymNoAttemptsMsg: 'Record a boulder attempt on the Gym tab to see it here.',
  gymAttemptsCount: (count) => (count === 1 ? '1 attempt' : `${count} attempts`),
  gymClearAll: 'Clear All',
  gymClearAllTitle: 'Clear All Recordings',
  gymClearAllMessage: 'Delete all recordings and their video files? This cannot be undone.',
  gymDelete: 'Delete',
  gymDeleteTitle: 'Delete Recording',
  gymDeleteMessage: 'Delete this recording and its video file? This cannot be undone.',
  gymDeleteErrorTitle: 'Delete Failed',
  gymDeleteErrorMessage: 'Could not delete the recording. Please try again.',
  gymUnavailableTitle: 'Recording Unavailable',
  gymUnavailableMessage: "This recording's video file could not be found on this device.",
  gymClosePlayer: 'Close',
  phaseCues: {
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
  },
};

const ja: AppStrings = {
  appTitle: 'ハングボードトレーナー',
  appSubtitle: '科学に基づく指の強化トレーニング',
  chooseProtocol: 'プロトコルを選択',
  researchSources:
    'Eva López-Rivera、Lattice Training、査読済みスポーツ科学の研究に基づく',
  researchFooter:
    '研究出典：López-Rivera & González-Badillo (2019)、Frontiers in Sports (2022)、Gilmore et al. (2024)',
  sessionInProgress: 'セッション進行中',
  sessionInProgressMsg: '既にワークアウトが実行中です。停止してから新しいものを開始してください。',
  cancel: 'キャンセル',
  goToTraining: 'トレーニングへ',
  history: '履歴',
  clear: '消去',
  sessions: 'セッション数',
  totalTime: '合計時間',
  noSessions: 'セッションなし',
  noSessionsMsg: 'ワークアウトを完了するとここに履歴が表示されます。',
  sets: 'セット数',
  grips: 'グリップ数',
  clearHistory: '履歴を消去',
  clearHistoryMsg: '全セッション記録を削除しますか？この操作は取り消せません。',
  noActiveWorkout: 'アクティブなワークアウトなし',
  noActiveWorkoutMsg: 'ワークアウトタブからプロトコルを選択してください。',
  chooseWorkout: 'ワークアウトを選択',
  stopWorkout: 'ワークアウト停止',
  stopWorkoutMsg: 'このセッションを終了してもよろしいですか？',
  stop: '停止',
  pause: '一時停止',
  resume: '再開',
  paused: '一時停止中',
  sessionComplete: 'セッション完了！',
  viewHistory: '履歴を見る',
  setOf: (c, t) => `セット ${c}/${t}`,
  repOf: (c, t) => `レップ ${c}/${t}`,
  gripOf: (c, t) => `グリップ ${c}/${t}`,
  difficulty: {
    beginner: '初心者',
    intermediate: '中級者',
    advanced: '上級者',
  },
  ttsLang: 'ja-JP',
  maxHangTitle: '最大ハングテスト',
  maxHangSubtitle: '最大ハング時間を計測して指の強さの進歩を追跡しましょう',
  maxHangSelectGrip: 'グリップを選択',
  maxHangPersonalBest: '自己ベスト',
  maxHangStartHang: 'ハング開始',
  maxHangRelease: '離す',
  maxHangLastAttempts: '最近の試み',
  maxHangNoAttempts: 'まだ試みがありません',
  maxHangNoAttemptsMsg: 'グリップを選択してハングを始めると記録が表示されます。',
  maxHangClearHistory: '記録を消去',
  maxHangClearHistoryMsg: '全ての最大ハング記録を削除しますか？取り消せません。',
  maxHangSeconds: (sec) => `${sec}秒`,
  maxHangNewPB: '新しい自己ベスト！',
  gymTitle: 'トライを記録',
  gymSubtitle: 'ボルダーのトライを撮影して結果を記録',
  gymRecord: '録画',
  gymStop: '停止',
  gymFlipCamera: 'カメラ切替',
  gymCameraStarting: 'カメラを起動中…',
  gymPermissionTitle: 'カメラとマイクへのアクセス',
  gymPermissionMessage:
    'ボルダーのトライを録画するにはカメラとマイクへのアクセスが必要です。両方を許可して録画を開始してください。',
  gymGrantPermission: 'アクセスを許可',
  gymOpenSettings: '設定を開く',
  gymFormTitle: 'トライを保存',
  gymNameLabel: 'ジム',
  gymNamePlaceholder: '例：Boulder Project',
  gymGradeLabel: 'グレード',
  gymGradePlaceholder: '例：V4',
  gymResultLabel: '結果',
  gymResultSend: '完登',
  gymResultAttempt: 'トライ',
  gymSave: '保存',
  gymSaving: '保存中…',
  gymDiscard: '破棄',
  gymDiscardTitle: '録画を破棄',
  gymDiscardMessage: 'この録画を削除しますか？保存されません。',
  gymSaveErrorTitle: '保存に失敗',
  gymSaveErrorMessage: '録画を保存できませんでした。もう一度お試しください。',
  gymLogTitle: 'ボルダー記録',
  gymRecordingsLabel: '録画数',
  gymStorageLabel: '使用容量',
  gymManageHint: 'タップで再生・長押しで削除',
  gymNoAttempts: '録画がありません',
  gymNoAttemptsMsg: 'ジムタブでボルダーのトライを録画するとここに表示されます。',
  gymAttemptsCount: (count) => `${count}トライ`,
  gymClearAll: 'すべて消去',
  gymClearAllTitle: 'すべての録画を消去',
  gymClearAllMessage: 'すべての録画と動画ファイルを削除しますか？取り消せません。',
  gymDelete: '削除',
  gymDeleteTitle: '録画を削除',
  gymDeleteMessage: 'この録画と動画ファイルを削除しますか？取り消せません。',
  gymDeleteErrorTitle: '削除に失敗',
  gymDeleteErrorMessage: '録画を削除できませんでした。もう一度お試しください。',
  gymUnavailableTitle: '録画は利用できません',
  gymUnavailableMessage: 'この録画の動画ファイルがこの端末で見つかりませんでした。',
  gymClosePlayer: '閉じる',
  phaseCues: {
    warmup: [
      'ウォームアップを始めましょう。軽い動きから徐々に進めてください。',
      '指を徐々にウォームアップしてください。軽めから始めましょう。',
      'ワーキングセット前に血行を促進してください。',
    ],
    hangStart: [
      'ぶら下がってください。',
      'ハング開始。',
      'エッジに乗ってください。',
      'ゴー。全力で。',
    ],
    hangMid: [
      'ホールド。強く。',
      'ぶら下がり続けてください。体に力を入れて。',
      '中間点。グリップを維持してください。',
    ],
    restStart: [
      'レスト。',
      '休んでください。',
      'レストを取ってください。',
      '休んで。前腕を振ってください。',
    ],
    setComplete: [
      'セット完了。しっかり休んでください。',
      'よくできました。回復してください。',
      'セット終了。完全に休んでください。',
    ],
    countdown3: '3。',
    countdown2: '2。',
    countdown1: '1。',
    sessionComplete: [
      'セッション完了。素晴らしいワークアウトでした。',
      'ワークアウト終了。よく頑張りました。',
      '全セット完了。優秀なセッションでした。',
    ],
    nextGrip: (gripLabel: string) => `次のグリップ：${gripLabel}。`,
    setNumber: (current: number, total: number) => `セット ${current}/${total}。`,
    repNumber: (current: number, total: number) => `レップ ${current}/${total}。`,
  },
};

export const STRINGS: Record<Language, AppStrings> = { en, ja };

export function getStrings(lang: Language): AppStrings {
  return STRINGS[lang];
}

import { describe, it, expect, jest, beforeEach } from '@jest/globals';

// The store coordinates the filesystem through videoStorage; mock it so the
// reducers can be tested without touching disk.
jest.mock('../src/services/videoStorage', () => ({
  moveRecordingToDocuments: jest.fn(),
  getFileSizeBytes: jest.fn(),
  deleteVideoFile: jest.fn(),
  formatBytes: jest.fn(),
}));

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  useAttemptStore,
  capAttempts,
  groupAttemptsByGymAndDay,
  selectTotalSizeBytes,
  MAX_ATTEMPTS,
  type GymAttempt,
  type NewAttemptInput,
} from '../src/store/attemptStore';
import {
  moveRecordingToDocuments,
  getFileSizeBytes,
  deleteVideoFile,
} from '../src/services/videoStorage';

const mockMove = jest.mocked(moveRecordingToDocuments);
const mockSize = jest.mocked(getFileSizeBytes);
const mockDelete = jest.mocked(deleteVideoFile);

const STORAGE_KEY = 'hangboard-gym-attempts';
const PERSISTED_METADATA_KEYS = [
  'durationSec',
  'fileSizeBytes',
  'gymName',
  'grade',
  'id',
  'recordedAt',
  'result',
  'videoUri',
].sort();

function makeAttempt(overrides: Partial<GymAttempt> = {}): GymAttempt {
  return {
    id: 'attempt-x',
    videoUri: 'file:///documents/attempts/attempt-x.mov',
    fileSizeBytes: 1024,
    durationSec: 10,
    recordedAt: 1_700_000_000_000,
    gymName: 'Test Gym',
    grade: 'V3',
    result: 'attempt',
    ...overrides,
  };
}

function baseInput(overrides: Partial<NewAttemptInput> = {}): NewAttemptInput {
  return {
    tempUri: 'file:///cache/rec.mov',
    durationSec: 10,
    gymName: 'Test Gym',
    grade: 'V3',
    result: 'attempt',
    ...overrides,
  };
}

// Local-time timestamp so calendar-day grouping is timezone-independent.
const ts = (year: number, month: number, day: number, hour = 10): number =>
  new Date(year, month - 1, day, hour).getTime();

const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(async () => {
  jest.clearAllMocks();
  mockMove.mockImplementation(
    async (_tempUri: string, id: string) => `file:///documents/attempts/${id}.mov`
  );
  mockSize.mockResolvedValue(2048);
  mockDelete.mockResolvedValue(undefined);
  useAttemptStore.setState({ attempts: [] });
  await AsyncStorage.clear();
});

describe('capAttempts', () => {
  it('keeps everything and evicts nothing when under the cap', () => {
    const items = [makeAttempt({ id: 'a' }), makeAttempt({ id: 'b' })];
    expect(capAttempts(items, 3)).toEqual({ kept: items, evicted: [] });
  });

  it('keeps the newest `max` and evicts the oldest overflow', () => {
    const items = [
      makeAttempt({ id: 'new' }),
      makeAttempt({ id: 'mid' }),
      makeAttempt({ id: 'old' }),
    ];
    const { kept, evicted } = capAttempts(items, 2);
    expect(kept.map((a) => a.id)).toEqual(['new', 'mid']);
    expect(evicted.map((a) => a.id)).toEqual(['old']);
  });
});

describe('groupAttemptsByGymAndDay', () => {
  it('groups by gym name and calendar day of recordedAt', () => {
    const a = makeAttempt({ id: 'a', gymName: 'Boulder Co', recordedAt: ts(2024, 1, 15, 9) });
    const b = makeAttempt({ id: 'b', gymName: 'Boulder Co', recordedAt: ts(2024, 1, 15, 20) });
    const c = makeAttempt({ id: 'c', gymName: 'Boulder Co', recordedAt: ts(2024, 1, 16, 9) });
    const d = makeAttempt({ id: 'd', gymName: 'Summit', recordedAt: ts(2024, 1, 15, 9) });

    const groups = groupAttemptsByGymAndDay([a, b, c, d]);

    expect(groups).toHaveLength(3);
    const sameDaySameGym = groups.find(
      (g) => g.gymName === 'Boulder Co' && g.dayKey === '2024-01-15'
    );
    expect(sameDaySameGym?.attempts.map((x) => x.id)).toEqual(['a', 'b']);
    expect(
      groups.some((g) => g.gymName === 'Boulder Co' && g.dayKey === '2024-01-16')
    ).toBe(true);
    expect(groups.some((g) => g.gymName === 'Summit' && g.dayKey === '2024-01-15')).toBe(
      true
    );
  });

  it('preserves newest-first order across groups', () => {
    const newest = makeAttempt({ id: 'n', gymName: 'A', recordedAt: ts(2024, 3, 2) });
    const oldest = makeAttempt({ id: 'o', gymName: 'B', recordedAt: ts(2024, 3, 1) });
    expect(groupAttemptsByGymAndDay([newest, oldest]).map((g) => g.gymName)).toEqual([
      'A',
      'B',
    ]);
  });
});

describe('selectTotalSizeBytes', () => {
  it('sums fileSizeBytes across attempts', () => {
    expect(
      selectTotalSizeBytes([
        makeAttempt({ fileSizeBytes: 100 }),
        makeAttempt({ fileSizeBytes: 250 }),
      ])
    ).toBe(350);
  });

  it('is 0 for an empty list', () => {
    expect(selectTotalSizeBytes([])).toBe(0);
  });
});

describe('addAttempt', () => {
  it('moves the clip, records the metadata, and prepends newest-first', async () => {
    mockSize.mockResolvedValueOnce(4096);
    const attempt = await useAttemptStore
      .getState()
      .addAttempt(baseInput({ gymName: 'Boulder Co', grade: 'V4', result: 'send', durationSec: 12 }));

    expect(mockMove).toHaveBeenCalledWith('file:///cache/rec.mov', attempt.id);
    expect(attempt.videoUri).toBe(`file:///documents/attempts/${attempt.id}.mov`);
    expect(attempt.fileSizeBytes).toBe(4096);
    expect(attempt.gymName).toBe('Boulder Co');
    expect(attempt.grade).toBe('V4');
    expect(attempt.result).toBe('send');
    expect(attempt.durationSec).toBe(12);
    expect(typeof attempt.recordedAt).toBe('number');
    expect(useAttemptStore.getState().attempts[0].id).toBe(attempt.id);
  });

  it('persists metadata only — no video binary reaches AsyncStorage', async () => {
    const attempt = await useAttemptStore.getState().addAttempt(baseInput());
    await flush();

    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    expect(raw).toBeTruthy();
    const persisted = JSON.parse(raw as string);
    const stored = persisted.state.attempts[0];

    expect(Object.keys(stored).sort()).toEqual(PERSISTED_METADATA_KEYS);
    expect(stored.videoUri).toBe(attempt.videoUri);
    expect(stored.videoUri.startsWith('file://')).toBe(true);
    expect(stored.videoUri.startsWith('data:')).toBe(false);
  });
});

describe('deleteAttempt', () => {
  it('deletes the file first, then removes the record', async () => {
    const attempt = await useAttemptStore.getState().addAttempt(baseInput());
    await useAttemptStore.getState().deleteAttempt(attempt.id);

    expect(mockDelete).toHaveBeenCalledWith(attempt.videoUri);
    expect(useAttemptStore.getState().attempts).toHaveLength(0);
  });

  it('keeps the record when file deletion fails — never a dangling record', async () => {
    const attempt = await useAttemptStore.getState().addAttempt(baseInput());
    mockDelete.mockRejectedValueOnce(new Error('EIO'));

    await expect(
      useAttemptStore.getState().deleteAttempt(attempt.id)
    ).rejects.toThrow('EIO');

    const { attempts } = useAttemptStore.getState();
    expect(attempts).toHaveLength(1);
    expect(attempts[0].id).toBe(attempt.id);
  });

  it('is a no-op for an unknown id', async () => {
    await useAttemptStore.getState().deleteAttempt('does-not-exist');
    expect(mockDelete).not.toHaveBeenCalled();
  });
});

describe('clearAttempts', () => {
  it('deletes every file and empties the list', async () => {
    const a1 = await useAttemptStore.getState().addAttempt(baseInput());
    const a2 = await useAttemptStore.getState().addAttempt(baseInput());
    mockDelete.mockClear();

    await useAttemptStore.getState().clearAttempts();

    expect(mockDelete).toHaveBeenCalledTimes(2);
    expect(mockDelete).toHaveBeenCalledWith(a1.videoUri);
    expect(mockDelete).toHaveBeenCalledWith(a2.videoUri);
    expect(useAttemptStore.getState().attempts).toHaveLength(0);
  });
});

describe('eviction on addAttempt', () => {
  it('evicts the oldest attempt and deletes its file when the cap is exceeded', async () => {
    // Unique per-call videoUri so the oldest clip is identifiable regardless of id.
    let clip = 0;
    mockMove.mockImplementation(async () => `file:///documents/attempts/clip-${clip++}.mov`);

    const created: GymAttempt[] = [];
    for (let i = 0; i < MAX_ATTEMPTS + 1; i++) {
      created.push(await useAttemptStore.getState().addAttempt(baseInput()));
    }

    const { attempts } = useAttemptStore.getState();
    const oldest = created[0];
    expect(attempts).toHaveLength(MAX_ATTEMPTS);
    expect(attempts.some((a) => a.videoUri === oldest.videoUri)).toBe(false);
    expect(mockDelete).toHaveBeenCalledWith(oldest.videoUri);
  });
});

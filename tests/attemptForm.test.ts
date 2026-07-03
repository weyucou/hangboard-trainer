import { describe, it, expect } from '@jest/globals';
import {
  formatElapsed,
  isAttemptFormValid,
  buildAttemptInput,
  type AttemptFormValues,
  type PendingRecording,
} from '../src/gym/attemptForm';

describe('formatElapsed', () => {
  it('formats sub-minute durations as 0:SS with a zero-padded seconds field', () => {
    expect(formatElapsed(0)).toBe('0:00');
    expect(formatElapsed(7_000)).toBe('0:07');
    expect(formatElapsed(59_999)).toBe('0:59');
  });

  it('rolls seconds into minutes past 60 seconds', () => {
    expect(formatElapsed(60_000)).toBe('1:00');
    expect(formatElapsed(83_000)).toBe('1:23');
    expect(formatElapsed(600_000)).toBe('10:00');
  });

  it('floors partial seconds and clamps negative input to 0:00', () => {
    expect(formatElapsed(1_950)).toBe('0:01');
    expect(formatElapsed(-500)).toBe('0:00');
  });
});

describe('isAttemptFormValid', () => {
  const base: AttemptFormValues = { gymName: 'Boulder Project', grade: 'V4', result: 'send' };

  it('is valid when both gym name and grade have non-whitespace text', () => {
    expect(isAttemptFormValid(base)).toBe(true);
  });

  it('is invalid when gym name is empty or whitespace-only', () => {
    expect(isAttemptFormValid({ ...base, gymName: '' })).toBe(false);
    expect(isAttemptFormValid({ ...base, gymName: '   ' })).toBe(false);
  });

  it('is invalid when grade is empty or whitespace-only', () => {
    expect(isAttemptFormValid({ ...base, grade: '' })).toBe(false);
    expect(isAttemptFormValid({ ...base, grade: '\t' })).toBe(false);
  });
});

describe('buildAttemptInput', () => {
  const recording: PendingRecording = { tempUri: 'file:///cache/rec.mov', durationSec: 12 };

  it('carries the recording uri/duration and the selected result through unchanged', () => {
    const input = buildAttemptInput(
      { gymName: 'Gym', grade: 'V5', result: 'attempt' },
      recording
    );
    expect(input).toEqual({
      tempUri: 'file:///cache/rec.mov',
      durationSec: 12,
      gymName: 'Gym',
      grade: 'V5',
      result: 'attempt',
    });
  });

  it('trims surrounding whitespace from the free-text fields', () => {
    const input = buildAttemptInput(
      { gymName: '  Boulder Project  ', grade: '  V4 ', result: 'send' },
      recording
    );
    expect(input.gymName).toBe('Boulder Project');
    expect(input.grade).toBe('V4');
  });
});

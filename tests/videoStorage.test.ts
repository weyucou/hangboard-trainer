import { describe, it, expect, jest } from '@jest/globals';

// Mock the legacy expo-file-system API so importing videoStorage never reaches a
// native module. formatBytes / attemptVideoUri are pure and need no filesystem.
jest.mock('expo-file-system/legacy', () => ({
  documentDirectory: 'file:///documents/',
  getInfoAsync: jest.fn(),
  moveAsync: jest.fn(),
  deleteAsync: jest.fn(),
  makeDirectoryAsync: jest.fn(),
}));

import { getInfoAsync } from 'expo-file-system/legacy';
import { formatBytes, attemptVideoUri, videoFileExists } from '../src/services/videoStorage';

const mockGetInfo = jest.mocked(getInfoAsync);

describe('formatBytes', () => {
  it('renders non-positive and non-finite input as "0 B"', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(-100)).toBe('0 B');
    expect(formatBytes(Number.NaN)).toBe('0 B');
    expect(formatBytes(Number.POSITIVE_INFINITY)).toBe('0 B');
  });

  it('renders sub-kilobyte sizes with the B unit and no decimals', () => {
    expect(formatBytes(1)).toBe('1 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1023)).toBe('1023 B');
  });

  it('renders KB / MB / GB with one decimal place', () => {
    expect(formatBytes(1024)).toBe('1.0 KB');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(1024 * 1024)).toBe('1.0 MB');
    expect(formatBytes(5.5 * 1024 * 1024)).toBe('5.5 MB');
    expect(formatBytes(1024 ** 3)).toBe('1.0 GB');
  });

  it('caps very large sizes at the TB unit', () => {
    expect(formatBytes(1024 ** 5)).toBe('1024.0 TB');
  });
});

describe('attemptVideoUri', () => {
  it('builds a .mov path under the attempts/ document directory', () => {
    expect(attemptVideoUri('attempt-1')).toBe(
      'file:///documents/attempts/attempt-1.mov'
    );
  });
});

describe('videoFileExists', () => {
  it('is true when the file is present on disk', async () => {
    mockGetInfo.mockResolvedValueOnce({ exists: true, uri: 'file:///v.mov', size: 10 } as never);
    await expect(videoFileExists('file:///v.mov')).resolves.toBe(true);
    expect(mockGetInfo).toHaveBeenCalledWith('file:///v.mov');
  });

  it('is false when the file is missing', async () => {
    mockGetInfo.mockResolvedValueOnce({ exists: false, uri: 'file:///gone.mov' } as never);
    await expect(videoFileExists('file:///gone.mov')).resolves.toBe(false);
  });
});

import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from '@jest/globals';
import appConfig from '../app.json';
import packageJson from '../package.json';
import routerPackage from 'expo-router/package.json';

const ROOT = resolve(__dirname, '..');

function collectLocalPaths(value: unknown): string[] {
  if (typeof value === 'string') return value.startsWith('./') ? [value] : [];
  if (value === null || typeof value !== 'object') return [];
  return Object.values(value).flatMap(collectLocalPaths);
}

describe('app.json', () => {
  it('references only files that exist', () => {
    const paths = collectLocalPaths(appConfig);
    expect(paths).not.toHaveLength(0);
    expect(paths.filter((path) => !existsSync(resolve(ROOT, path)))).toEqual([]);
  });
});

describe('package.json', () => {
  // .npmrc sets legacy-peer-deps=true, so npm neither installs nor reports a missing peer.
  it('declares the peers expo-router requires', () => {
    const { dependencies, peerDependencies, peerDependenciesMeta } = routerPackage;
    // Optional peers, and peers expo-router also installs itself, need no declaration.
    const satisfied = { ...peerDependenciesMeta, ...dependencies, ...packageJson.dependencies };
    expect(Object.keys(peerDependencies).filter((name) => !(name in satisfied))).toEqual([]);
  });
});

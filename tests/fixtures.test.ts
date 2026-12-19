import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { normalizeCharacters } from '../src/lib/normalize.ts';
import type { Melody, RawDataset } from '../src/types.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const json = (path: string) => JSON.parse(readFileSync(join(root, path), 'utf8'));
const characters = normalizeCharacters(json('src/data/characters.json') as RawDataset);
const melodies = json('src/data/melodies.json') as Melody[];
const cards = json('src/data/card-pool.json');
const manifest = json('src/data/asset-manifest.json') as {
  generator: { path: string; sha256: string; networkRequired: boolean };
  assets: Array<{ path: string; bytes: number; sha256: string }>;
};
const sha256 = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

test('every selectable fictional clue resolves to a reviewed local resource', () => {
  assert.equal(characters.length, 12);
  assert.equal(new Set(characters.map((character) => character.id)).size, characters.length);
  assert.equal(new Set(characters.map((character) => character.movie)).size, 4);
  const referenced = new Set<string>();
  const addLocal = (url: string) => {
    assert.match(url, /^\/(?:characters|silhouette|cards|audio)\/[a-z0-9_./-]+$/);
    assert.ok(!url.includes('..'));
    const path = `public${url}`;
    assert.ok(manifest.assets.some((entry) => entry.path === path), `${path} must have provenance`);
    assert.ok(readFileSync(join(root, path)).length > 0);
    referenced.add(path);
  };
  for (const character of characters) {
    assert.ok(character.emojis.length >= 5);
    addLocal(`/characters/${character.imageFile}`);
    addLocal(`/silhouette/${character.silhouettePath}`);
    assert.ok(cards[character.name]?.length > 0, `Card mode must support ${character.name}`);
    for (const card of cards[character.name]) addLocal(card.url_imagen);
  }
  assert.equal(melodies.length, 4);
  for (const melody of melodies) {
    const source = melody.gameplay.audio_source;
    assert.equal(source.is_local, true);
    addLocal(source.url);
    const audio = readFileSync(join(root, `public${source.url}`));
    assert.equal(audio.toString('ascii', 0, 4), 'RIFF');
    assert.equal(audio.toString('ascii', 8, 12), 'WAVE');
    assert.equal(audio.readUInt16LE(20), 1, 'PCM encoding');
    assert.equal(audio.readUInt16LE(22), 1, 'mono');
    assert.equal(audio.readUInt32LE(24), 11_025);
    assert.equal(audio.readUInt16LE(34), 16);
    const seconds = audio.readUInt32LE(40) / audio.readUInt32LE(28);
    assert.equal(seconds, 6);
    assert.ok(source.clues.every((clue) => clue.start_time >= 0
      && clue.end_time > clue.start_time && clue.end_time <= seconds));
  }
  assert.equal(referenced.size, 40, '12 portraits, 12 silhouettes, 12 cards and 4 cues');
});

test('the provenance manifest covers all distributed media and matches its bytes', () => {
  const paths = new Set(manifest.assets.map((entry) => entry.path));
  const publicFiles: string[] = [];
  const walk = (directory: string) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) walk(path);
      else publicFiles.push(relative(root, path));
    }
  };
  walk(join(root, 'public'));
  assert.ok(publicFiles.every((path) => paths.has(path)), 'No unregistered public resource');
  for (const entry of manifest.assets) {
    const fullPath = resolve(root, entry.path);
    assert.ok(fullPath.startsWith(root));
    const bytes = readFileSync(fullPath);
    assert.equal(bytes.length, entry.bytes, entry.path);
    assert.equal(sha256(bytes), entry.sha256, entry.path);
    if (entry.path.endsWith('.svg')) {
      const svg = bytes.toString('utf8');
      assert.match(svg, /^<svg\b/);
      assert.doesNotMatch(svg, /<(?:script|image|foreignObject)\b/i);
      assert.doesNotMatch(svg, /(?:href|src)\s*=\s*["'](?:https?:|\/\/|data:)/i);
    }
  }
  assert.equal(manifest.generator.networkRequired, false);
  assert.equal(sha256(readFileSync(join(root, manifest.generator.path))), manifest.generator.sha256);
});

test('fixtures reproduce byte for byte in an empty directory without source assets', () => {
  const isolated = mkdtempSync(join(tmpdir(), 'mousdle-fixtures-'));
  try {
    const destination = join(isolated, manifest.generator.path);
    mkdirSync(dirname(destination), { recursive: true });
    copyFileSync(join(root, manifest.generator.path), destination);
    execFileSync(process.execPath, [destination], { cwd: isolated, stdio: 'pipe', timeout: 10_000 });
    for (const { path } of manifest.assets) {
      assert.deepEqual(readFileSync(join(isolated, path)), readFileSync(join(root, path)), path);
    }
    assert.deepEqual(
      readFileSync(join(isolated, 'src/data/asset-manifest.json')),
      readFileSync(join(root, 'src/data/asset-manifest.json')),
    );
  } finally {
    rmSync(isolated, { recursive: true, force: true });
  }
});

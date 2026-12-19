import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { normalizeCharacters } from '../src/lib/normalize.ts';
import {
  createTileComparisons, getDailyCard, getDailyCharacter,
  getDailyEmojiCharacter, getDailySilhouetteCharacter,
  getDailySong, getGameDateString,
} from '../src/lib/game.ts';
import type { Melody, RawDataset } from '../src/types.ts';

const json = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const characters = normalizeCharacters(json('../src/data/characters.json') as RawDataset);
const melodies = json('../src/data/melodies.json') as Melody[];
const cards = json('../src/data/card-pool.json');

test('a local calendar day gives stable challenges, and the next day rotates them', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 19, 0, 1) });
  const choose = () => ({
    classic: getDailyCharacter(characters).id,
    emoji: getDailyEmojiCharacter(characters).id,
    silhouette: getDailySilhouetteCharacter(characters).id,
    melody: getDailySong(melodies).id,
    card: getDailyCard(cards).card.id,
  });
  const first = choose();
  assert.equal(getGameDateString(), '2026-12-19');
  assert.equal(new Set([first.classic, first.emoji, first.silhouette]).size, 3);
  t.mock.timers.setTime(new Date(2026, 11, 19, 23, 59).getTime());
  assert.deepEqual(choose(), first);
  t.mock.timers.setTime(new Date(2026, 11, 20, 0, 1).getTime());
  assert.equal(getGameDateString(), '2026-12-20');
  const tomorrow = choose();
  for (const mode of Object.keys(first) as Array<keyof typeof first>) {
    assert.notEqual(tomorrow[mode], first[mode], `${mode} should rotate on this adjacent day`);
  }
});

test('daily choices remain valid at both sides of the original date epoch', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2024, 11, 29, 12) });
  for (const day of [new Date(2024, 11, 29, 12), new Date(2026, 11, 19, 12)]) {
    t.mock.timers.setTime(day.getTime());
    for (const select of [getDailyCharacter, getDailyEmojiCharacter, getDailySilhouetteCharacter]) {
      assert.ok(characters.some((character) => character.id === select(characters).id));
    }
    assert.ok(melodies.some((melody) => melody.id === getDailySong(melodies).id));
    const card = getDailyCard(cards);
    assert.ok(characters.some((character) => character.name === card.characterName));
    assert.ok(cards[card.characterName].some((entry: { id: string }) => entry.id === card.card.id));
  }
});

test('winning comparisons and directional year hints preserve the clue contract', () => {
  const character = characters[0];
  const winning = createTileComparisons(character, character);
  assert.ok(winning.every((tile) => tile.state === 'exact'));
  assert.equal(winning.find((tile) => tile.key === 'character')?.value, character.name);

  const compareYear = (year: number) => createTileComparisons(
    { ...character, year }, character,
  ).find((tile) => tile.key === 'year')!;
  assert.deepEqual(
    [compareYear(character.year - 5).state, compareYear(character.year - 5).hint],
    ['near', 'Later ↑'],
  );
  assert.deepEqual(
    [compareYear(character.year + 6).state, compareYear(character.year + 6).hint],
    ['miss', 'Earlier ↓'],
  );
  const different = createTileComparisons({
    ...character, id: 'another-character', movie: 'Another fictional world',
    powers: !character.powers,
  }, character);
  for (const key of ['character', 'movie', 'magic']) {
    assert.equal(different.find((tile) => tile.key === key)?.state, 'miss');
  }
});

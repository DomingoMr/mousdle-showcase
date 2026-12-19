import { dom } from './dom-setup.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, afterEach, beforeEach, test } from 'node:test';
import React from 'react';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import App from '../src/App.tsx';
import { normalizeCharacters } from '../src/lib/normalize.ts';
import {
  getDailyCard, getDailyCharacter, getDailyEmojiCharacter,
  getDailySilhouetteCharacter, getDailySong, getGameDateString,
} from '../src/lib/game.ts';
import type { Melody, RawDataset } from '../src/types.ts';

const json = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const characters = normalizeCharacters(json('../src/data/characters.json') as RawDataset);
const melodies = json('../src/data/melodies.json') as Melody[];
const cardPool = json('../src/data/card-pool.json');
const storage = {
  classic: 'mousdle-showcase-daily-state-v4', emoji: 'mousdle-showcase-emoji-state-v1',
  silhouette: 'mousdle-showcase-silhouette-state-v1', card: 'mousdle-showcase-card-state-v1',
  song: 'mousdle-showcase-song-state-v1',
};

beforeEach(() => {
  cleanup();
  localStorage.clear();
  dom.window.history.replaceState(null, '', '/');
});
afterEach(() => cleanup());
after(() => dom.window.close());

const modes = [
  ['classic', 'Classic', () => getDailyCharacter(characters)],
  ['emoji', 'Emoji', () => getDailyEmojiCharacter(characters)],
  ['silhouette', 'Silhouette', () => getDailySilhouetteCharacter(characters)],
  ['card', 'Card', () => {
    const choice = getDailyCard(cardPool);
    return characters.find((character) => character.name === choice.characterName)!;
  }],
] as const;

for (const [mode, title, dailySecret] of modes) {
  test(`${title}: choose a mode, submit a real answer, and restore the completed day`, async (t) => {
    t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 19, 12) });
    t.mock.method(globalThis, 'fetch', async (input: RequestInfo | URL) => {
      assert.match(String(input), /^\/api\/rankings(?:\?|$)/);
      return Response.json([]);
    });
    const secret = dailySecret();
    const ui = render(<App />);
    fireEvent.click(ui.getByRole('button', { name: new RegExp(title) }));
    const search = ui.getByRole('textbox', { name: 'Search a character' });
    fireEvent.change(search, { target: { value: secret.name } });
    fireEvent.click(ui.getByRole('button', { name: 'Submit guess' }));
    await waitFor(() => assert.match(ui.container.querySelector('.win-banner')?.textContent ?? '',
      new RegExp(`You found ${secret.name} in 1 guess!`)));
    assert.equal((search as HTMLInputElement).disabled, true);
    assert.deepEqual(JSON.parse(localStorage.getItem(storage[mode])!).guessIds, [secret.id]);
    const scoreState = JSON.parse(localStorage.getItem('mousdle-showcase-scores-v1')!);
    assert.equal(scoreState.scores[mode], 1000);
    ui.unmount();
    const restored = render(<App />);
    await waitFor(() => assert.match(restored.container.querySelector('.win-banner')?.textContent ?? '',
      new RegExp(`You found ${secret.name} in 1 guess!`)));
    assert.equal((restored.getByRole('textbox', { name: 'Search a character' }) as HTMLInputElement).disabled, true);
  });
}

test('Melody: the original local cue can be selected and a win survives remount', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 19, 12) });
  t.mock.method(globalThis, 'fetch', async (input: RequestInfo | URL) => {
    assert.match(String(input), /^\/api\/rankings(?:\?|$)/);
    return Response.json([]);
  });
  const secret = getDailySong(melodies);
  const ui = render(<App />);
  fireEvent.click(ui.getByRole('button', { name: /Melody/ }));
  const audio = ui.container.querySelector('.song-display audio');
  assert.equal(audio?.getAttribute('src'), secret.gameplay.audio_source.url);
  fireEvent.change(ui.getByRole('textbox', { name: 'Search a melody' }), {
    target: { value: secret.metadata.titles.en_US },
  });
  fireEvent.click(ui.getByRole('button', { name: 'Submit guess' }));
  await waitFor(() => assert.match(ui.container.querySelector('.song-win-title')?.textContent ?? '', /Nice!/));
  const saved = JSON.parse(localStorage.getItem(storage.song)!);
  assert.equal(saved.hasWon, true);
  assert.deepEqual(saved.guessedSongIds, [secret.id]);
  ui.unmount();
  const restored = render(<App />);
  await waitFor(() => assert.match(restored.container.querySelector('.song-win-title')?.textContent ?? '', /Nice!/));
  assert.equal(restored.queryByRole('textbox', { name: 'Search a melody' }), null);
});

test('legacy keys and yesterday’s guesses do not contaminate the independent sample', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 19, 12) });
  const legacy = JSON.stringify({ date: getGameDateString(), guessIds: [getDailyCharacter(characters).id] });
  localStorage.setItem('ouag-daily-state-v4', legacy);
  localStorage.setItem(storage.classic, JSON.stringify({ date: '2026-12-18', guessIds: [getDailyCharacter(characters).id] }));
  dom.window.history.replaceState(null, '', '/#classic');
  const ui = render(<App />);
  assert.equal(ui.container.querySelector('.win-banner'), null);
  assert.equal((ui.getByRole('textbox', { name: 'Search a character' }) as HTMLInputElement).disabled, false);
  assert.deepEqual(JSON.parse(localStorage.getItem(storage.classic)!).guessIds, []);
  assert.equal(localStorage.getItem('ouag-daily-state-v4'), legacy, 'Do not delete or rewrite another app’s state');
});

test('malformed guesses recover to a playable state, and unknown IDs are discarded', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 19, 12) });
  localStorage.setItem(storage.classic, '{not json');
  localStorage.setItem(storage.emoji, JSON.stringify({ date: getGameDateString(), guessIds: ['not-in-this-roster'] }));
  dom.window.history.replaceState(null, '', '/#classic');
  const ui = render(<App />);
  assert.equal((ui.getByRole('textbox', { name: 'Search a character' }) as HTMLInputElement).disabled, false);
  assert.deepEqual(JSON.parse(localStorage.getItem(storage.classic)!).guessIds, []);
  assert.deepEqual(JSON.parse(localStorage.getItem(storage.emoji)!).guessIds, []);
});

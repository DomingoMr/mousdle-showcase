import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { Server } from 'node:http';
import { once } from 'node:events';
import { onRequestGet, onRequestPost } from '../functions/api/rankings.ts';
import type { RankingStore } from '../functions/api/rankings.ts';
import { MemoryRankingStore, createLocalRankingMiddleware } from '../dev/local-rankings.ts';

const submission = (overrides = {}) => ({
  name: 'Local player', playerId: 'player-1', mode: 'classic', score: 850, date: '2026-12-19', ...overrides,
});
function get(store: RankingStore, query = 'date=2026-12-19&mode=classic') {
  return onRequestGet({ request: new Request(`http://127.0.0.1/api/rankings?${query}`), env: { RANKINGS: store } });
}
function post(store: RankingStore, body: unknown) {
  return onRequestPost({
    request: new Request('http://127.0.0.1/api/rankings', { method: 'POST', body: JSON.stringify(body) }),
    env: { RANKINGS: store },
  });
}

test('daily ranking keeps only the best score per player and separates modes and dates', async () => {
  const store = new MemoryRankingStore();
  assert.deepEqual(await (await get(store)).json(), []);
  await post(store, submission());
  await post(store, submission({ score: 100, name: 'Renamed' }));
  await post(store, submission({ score: 1000, playerId: 'player-2', name: 'Other' }));
  assert.deepEqual(await (await get(store)).json(), [
    { name: 'Other', playerId: 'player-2', score: 1000 },
    { name: 'Renamed', playerId: 'player-1', score: 850 },
  ]);
  assert.deepEqual(await (await get(store, 'mode=emoji&date=2026-12-19')).json(), []);
  assert.deepEqual(await (await get(store, 'mode=classic&date=2026-12-18')).json(), []);
});

test('weekly and monthly totals stop at the requested day and use Monday/month boundaries', async () => {
  const store = new MemoryRankingStore();
  for (const [date, score] of [['2026-11-30', 1000], ['2026-12-01', 100], ['2026-12-13', 300], ['2026-12-14', 500], ['2026-12-19', 850], ['2026-12-20', 1000]] as const) {
    assert.equal((await post(store, submission({ date, score }))).status, 200);
  }
  const weekly = await (await get(store, 'mode=classic&date=2026-12-19&period=weekly')).json();
  const monthly = await (await get(store, 'mode=classic&date=2026-12-19&period=monthly')).json();
  assert.equal(weekly[0].score, 1350);
  assert.equal(monthly[0].score, 1750);
});

test('rankings return the highest 100 players rather than insertion order', async () => {
  const store = new MemoryRankingStore();
  for (let i = 0; i < 105; i++) await post(store, submission({ playerId: `p-${i}`, score: i }));
  const rows = await (await get(store)).json();
  assert.equal(rows.length, 100);
  assert.equal(rows[0].score, 104);
  assert.equal(rows.at(-1).score, 5);
});

test('calendar, mode, period and score inputs are validated before storage changes', async () => {
  const store = new MemoryRankingStore();
  for (const query of ['date=2026-02-30', 'date=garbage', 'date=2026-12-19&mode=other', 'date=2026-12-19&period=yearly']) {
    assert.equal((await get(store, query)).status, 400);
  }
  for (const input of [null, [], submission({ date: '2026-02-30' }), submission({ score: 1001 }), submission({ score: -1 }), submission({ score: 4.5 }), submission({ mode: 'other' }), submission({ name: ' ' }), submission({ playerId: '../key' }), submission({ name: 'a'.repeat(41) })]) {
    assert.equal((await post(store, input)).status, 400);
  }
  assert.deepEqual(await (await get(store)).json(), []);
  assert.equal((await post(store, submission({ date: '2024-02-29' }))).status, 200);
});

test('malformed JSON, oversized bodies and storage failures have bounded safe responses', async () => {
  const store = new MemoryRankingStore();
  const malformed = new Request('http://127.0.0.1/api/rankings', { method: 'POST', body: '{' });
  assert.equal((await onRequestPost({ request: malformed, env: { RANKINGS: store } })).status, 400);
  assert.equal((await post(store, submission({ extra: 'x'.repeat(9000) }))).status, 413);
  const broken = { async get() { throw new Error('private storage diagnostic'); }, async put() {} };
  const response = await get(broken);
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { error: 'Ranking operation failed' });
});

test('new store represents a restart and does not inherit another local session', async () => {
  const first = new MemoryRankingStore();
  await post(first, submission());
  assert.equal((await (await get(first)).json()).length, 1);
  assert.deepEqual(await (await get(new MemoryRankingStore())).json(), []);
});

async function startLocalServer(): Promise<{ server: Server; origin: string }> {
  const middleware = createLocalRankingMiddleware();
  const server = createServer((req, res) => middleware(req, res, () => { res.writeHead(404); res.end(); }));
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  return { server, origin: `http://127.0.0.1:${address.port}` };
}

test('local HTTP bridge handles concurrent writes and rejects other routes/methods/origins/oversized bodies', async () => {
  const { server, origin } = await startLocalServer();
  try {
    const url = origin + '/api/rankings';
    const replies = await Promise.all(Array.from({ length: 20 }, (_, i) => fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify(submission({ playerId: `concurrent-${i}`, score: 100 + i })),
    })));
    assert.ok(replies.every((reply) => reply.status === 200));
    assert.equal((await (await fetch(url + '?mode=classic&date=2026-12-19')).json()).length, 20);
    assert.equal((await fetch(origin + '/api/other')).status, 404);
    assert.equal((await fetch(url, { method: 'DELETE' })).status, 405);
    assert.equal((await fetch(url, { headers: { Origin: 'https://unrelated.invalid' } })).status, 403);
    assert.equal((await fetch(url, { method: 'POST', body: '{}' })).status, 415);
    assert.equal((await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: 'x'.repeat(9000) })).status, 413);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});

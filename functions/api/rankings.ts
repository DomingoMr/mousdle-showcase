/** Ranking handlers adapted from Mousdle; the showcase injects local memory only. */
export interface RankingStore {
  get(key: string): Promise<string | null>;
  put(key: string, value: string): Promise<void>;
}
export interface RankingContext { request: Request; env: { RANKINGS: RankingStore } }
export type RankingEntry = { name: string; score: number; playerId: string };
type Mode = 'classic' | 'emoji' | 'silhouette' | 'song' | 'card';
type Submission = RankingEntry & { mode: Mode; date: string };
const MODES = new Set(['classic', 'emoji', 'silhouette', 'song', 'card']);
const MAX_BODY_BYTES = 8192;

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}
function validDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  if (year < 2000 || year > 2100) return false;
  return new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10) === value;
}
function validText(value: unknown, limit: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= limit
    && !/[\u0000-\u001f\u007f]/.test(value);
}
function parseSubmission(value: unknown): Submission | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const body = value as Record<string, unknown>;
  if (!validText(body.name, 40) || !validText(body.playerId, 80)
    || !/^[A-Za-z0-9_-]+$/.test(body.playerId)
    || typeof body.mode !== 'string' || !MODES.has(body.mode) || !validDate(body.date)
    || typeof body.score !== 'number' || !Number.isInteger(body.score) || body.score < 0 || body.score > 1000) return null;
  return { name: body.name.trim(), playerId: body.playerId, score: body.score, mode: body.mode as Mode, date: body.date };
}
function getPeriodDates(baseDate: string, period: 'weekly' | 'monthly'): string[] {
  const base = new Date(baseDate + 'T00:00:00.000Z');
  const start = new Date(base);
  if (period === 'weekly') start.setUTCDate(base.getUTCDate() - ((base.getUTCDay() + 6) % 7));
  else start.setUTCDate(1);
  const dates: string[] = [];
  for (const cursor = new Date(start); cursor <= base; cursor.setUTCDate(cursor.getUTCDate() + 1)) {
    dates.push(cursor.toISOString().slice(0, 10));
  }
  return dates;
}
function mergeRankingsByTotalScore(rankingsByDate: RankingEntry[][]): RankingEntry[] {
  const totals = new Map<string, RankingEntry>();
  for (const dayRanking of rankingsByDate) {
    for (const entry of dayRanking) {
      const previous = totals.get(entry.playerId);
      if (previous) { previous.score += entry.score; previous.name = entry.name; }
      else totals.set(entry.playerId, { ...entry });
    }
  }
  return [...totals.values()].sort((a, b) => b.score - a.score).slice(0, 100);
}
export async function onRequestGet(context: RankingContext): Promise<Response> {
  if (!context.env?.RANKINGS) return json({ error: 'Local ranking store is unavailable' }, 503);
  const url = new URL(context.request.url);
  const mode = url.searchParams.get('mode') || 'classic';
  const date = url.searchParams.get('date') || new Date().toISOString().slice(0, 10);
  const period = url.searchParams.get('period') || 'daily';
  if (!MODES.has(mode) || !validDate(date) || !['daily', 'weekly', 'monthly'].includes(period)) {
    return json({ error: 'Invalid mode, date or period' }, 400);
  }
  try {
    if (period === 'daily') {
      const data = await context.env.RANKINGS.get(`ranking:${date}:${mode}`);
      return json(data ? JSON.parse(data) : []);
    }
    const dates = getPeriodDates(date, period as 'weekly' | 'monthly');
    const data = await Promise.all(dates.map((day) => context.env.RANKINGS.get(`ranking:${day}:${mode}`)));
    return json(mergeRankingsByTotalScore(data.filter((row): row is string => row !== null)
      .map((row) => JSON.parse(row) as RankingEntry[])));
  } catch { return json({ error: 'Ranking operation failed' }, 500); }
}
/** Local HTTP writes are serialized; get/put alone is not a distributed transaction. */
export async function onRequestPost(context: RankingContext): Promise<Response> {
  if (!context.env?.RANKINGS) return json({ error: 'Local ranking store is unavailable' }, 503);
  let submitted: Submission | null;
  try {
    const text = await context.request.text();
    if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES) return json({ error: 'Request body is too large' }, 413);
    submitted = parseSubmission(JSON.parse(text));
  } catch { return json({ error: 'Invalid JSON body' }, 400); }
  if (!submitted) return json({ error: 'Invalid score submission' }, 400);
  try {
    const key = `ranking:${submitted.date}:${submitted.mode}`;
    const data = await context.env.RANKINGS.get(key);
    const rankings: RankingEntry[] = data ? JSON.parse(data) : [];
    const existing = rankings.find((entry) => entry.playerId === submitted.playerId);
    if (existing) { existing.name = submitted.name; existing.score = Math.max(existing.score, submitted.score); }
    else rankings.push({ name: submitted.name, score: submitted.score, playerId: submitted.playerId });
    rankings.sort((a, b) => b.score - a.score);
    const result = rankings.slice(0, 100);
    await context.env.RANKINGS.put(key, JSON.stringify(result));
    return json(result);
  } catch { return json({ error: 'Ranking operation failed' }, 500); }
}

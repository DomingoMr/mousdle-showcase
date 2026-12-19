import type { IncomingMessage, ServerResponse } from 'node:http';
import { onRequestGet, onRequestPost } from '../functions/api/rankings.ts';
import type { RankingStore } from '../functions/api/rankings.ts';

/** A new instance starts empty. No disk writes or remote provider are used. */
export class MemoryRankingStore implements RankingStore {
  private readonly values = new Map<string, string>();
  async get(key: string): Promise<string | null> { return this.values.get(key) ?? null; }
  async put(key: string, value: string): Promise<void> { this.values.set(key, value); }
}
const MAX_BODY_BYTES = 8192;
type Next = (error?: unknown) => void;
function send(res: ServerResponse, response: Response): Promise<void> {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => res.setHeader(key, value));
  res.setHeader('Cache-Control', 'no-store');
  return response.arrayBuffer().then((buffer) => { res.end(Buffer.from(buffer)); });
}
async function readBody(req: IncomingMessage): Promise<string | null> {
  const chunks: Buffer[] = []; let size = 0;
  for await (const chunk of req) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += bytes.length;
    if (size <= MAX_BODY_BYTES) chunks.push(bytes);
  }
  return size > MAX_BODY_BYTES ? null : Buffer.concat(chunks).toString('utf8');
}
/** Same-origin loopback HTTP bridge for Vite dev and preview. */
export function createLocalRankingMiddleware(store: RankingStore = new MemoryRankingStore()) {
  let writes: Promise<unknown> = Promise.resolve();
  return (req: IncomingMessage, res: ServerResponse, next: Next): void => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    if (url.pathname !== '/api/rankings') { next(); return; }
    const perform = async () => {
      const port = req.socket.localPort;
      const origins = new Set([`http://127.0.0.1:${port}`, `http://localhost:${port}`]);
      if (req.headers.origin && !origins.has(req.headers.origin)) {
        req.resume();
        await send(res, Response.json({ error: 'Only same-origin local requests are allowed' }, { status: 403 })); return;
      }
      if (req.method !== 'GET' && req.method !== 'POST') {
        req.resume();
        await send(res, Response.json({ error: 'Method not allowed' }, { status: 405, headers: { Allow: 'GET, POST' } })); return;
      }
      let body: string | undefined;
      if (req.method === 'POST') {
        if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
          req.resume();
          await send(res, Response.json({ error: 'Content-Type must be application/json' }, { status: 415 })); return;
        }
        const received = await readBody(req);
        if (received === null) { await send(res, Response.json({ error: 'Request body is too large' }, { status: 413 })); return; }
        body = received;
      }
      const request = new Request(`http://127.0.0.1:${port}${url.pathname}${url.search}`, {
        method: req.method, headers: { 'Content-Type': 'application/json' }, body,
      });
      const context = { request, env: { RANKINGS: store } };
      const operation = () => req.method === 'POST' ? onRequestPost(context) : onRequestGet(context);
      let response: Response;
      if (req.method === 'POST') {
        const queued = writes.then(operation);
        writes = queued.then(() => undefined, () => undefined);
        response = await queued;
      } else response = await operation();
      await send(res, response);
    };
    void perform().catch(() => {
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ error: 'Local ranking request failed' }));
      } else res.end();
    });
  };
}

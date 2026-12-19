import { readdir, readFile, lstat } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
async function files(dir) {
  const result = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    assert(!entry.isSymbolicLink(), `Symlink requires review: ${p}`);
    if (entry.isDirectory()) result.push(...await files(p)); else result.push(p);
  }
  return result;
}
const sources = [];
for (const name of ['src', 'public', 'dev', 'functions']) sources.push(...await files(path.join(root, name)));
for (const name of ['index.html', 'vite.config.ts']) sources.push(path.join(root, name));
const violations = [];
const excluded = /disney|lorcana|pixadle|hsmdle|mousdle\.com|spotify|ko-fi|googleapis|gstatic|ouag-/i;
for (const file of sources) {
  const relative = path.relative(root, file);
  assert((await lstat(file)).isFile());
  if (file.endsWith('.wav')) {
    const wav = await readFile(file);
    assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
    assert.equal(wav.toString('ascii', 8, 12), 'WAVE');
    continue;
  }
  assert(/\.(?:tsx?|json|css|html|svg)$/.test(file), `Unreviewed source format: ${relative}`);
  const text = await readFile(file, 'utf8');
  if (excluded.test(text)) violations.push(`${relative}: excluded name or source reference`);
  for (const match of text.matchAll(/https?:\/\/[^\s"'<>`]+/g)) {
    const url = match[0];
    if (url === 'http://www.w3.org/2000/svg' || /^http:\/\/(?:localhost|127\.0\.0\.1)(?::(?:\d+|\$\{port\}))?(?:\/|\$\{url\.pathname\}|$)/.test(url)) continue;
    violations.push(`${relative}: external runtime URL`);
  }
  if (/(?:eval\(|new Function\(|fetch\(\s*["']https?:)/.test(text)) violations.push(`${relative}: dynamic or external execution requires review`);
}
const top = await readdir(root);
for (const name of top) {
  if (/^(?:wrangler(?:\..+)?|\.dev\.vars|\.env(?:\..+)?)$/.test(name)) violations.push(`${name}: deployment or environment file excluded`);
}
assert.deepEqual(violations, [], 'Isolation review failed');
console.log(`Isolation check passed: ${sources.length} runtime/source files; no excluded references or external runtime URLs.`);

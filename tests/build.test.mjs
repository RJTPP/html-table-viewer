import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildHTML, engineSource, uiSource } from '../build.mjs';
import { createEngine } from './helpers.mjs';

const built = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');

function embeddedEngine(html) {
  const m = html.match(/<script type="text\/plain" id="worker-src">\n([\s\S]*?)<\/script>/);
  assert.ok(m, 'worker script found');
  return m[1];
}

test('index.html is up to date with src/ (run "npm run build")', () => {
  assert.equal(built, buildHTML());
});

test('index.html is self-contained: no external scripts, styles or fetches', () => {
  assert.doesNotMatch(built, /<script[^>]+src=/i);
  assert.doesNotMatch(built, /<link[^>]+rel=["']?stylesheet/i);
  assert.doesNotMatch(built, /\bfetch\(|XMLHttpRequest|https?:\/\/(?!www\.w3\.org)/);
});

test('the engine embedded in index.html is the engine in src/ and works', async () => {
  const source = embeddedEngine(built);
  assert.equal(source, engineSource());
  const e = createEngine(source);
  const msgs = await e.send({ t: 'sample', count: 500 });
  const ready = msgs.find((m) => m.t === 'ready');
  assert.equal(ready.n, 500);
  assert.equal(ready.names.length, 11);
});

test('the page script parses', () => {
  const m = built.match(/<script>\n\(function \(\) \{\n([\s\S]*?)\}\)\(\);\n<\/script>/);
  assert.ok(m, 'page script found');
  assert.doesNotThrow(() => new Function(m[1]));
  assert.doesNotThrow(() => new Function(uiSource()));
});

test('every element id the page script looks up exists in the markup', () => {
  const ids = new Set([...built.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const used = [...uiSource().matchAll(/\$\('([^']+)'\)/g)].map((m) => m[1]);
  assert.ok(used.length > 20);
  for (const id of used) assert.ok(ids.has(id), `#${id} is missing from src/index.html`);
});

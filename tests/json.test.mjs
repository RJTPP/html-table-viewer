import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEngine } from './helpers.mjs';

test('JSONL: skips bad lines, flattens nested objects, keeps arrays as JSON text', async () => {
  const e = createEngine();
  const ready = await e.load('{"a":1,"u":{"n":"x","tags":[1,2]}}\nnot json\n{"a":2,"b":null}\n\n{"a":"3"}\n', 'p');
  assert.equal(ready.format, 'jsonl');
  assert.equal(ready.n, 3);
  assert.equal(ready.skipped, 1);
  assert.deepEqual(ready.skippedLines, [2]);
  assert.deepEqual(ready.names, ['a', 'u.n', 'u.tags', 'b']);
  assert.equal(e.state.cols[2][0], '[1,2]');
});

test('JSON array with types', async () => {
  const ready = await createEngine().load('  [{"x":1},{"x":2,"y":true}]', 'a.json');
  assert.equal(ready.format, 'json');
  assert.equal(ready.n, 2);
  assert.deepEqual(ready.types, ['number', 'boolean']);
});

test('JSON object that wraps the rows', async () => {
  const ready = await createEngine().load('{\n "meta":1,\n "data":[{"k":"v"},{"k":"w"}]\n}', 'a.json');
  assert.equal(ready.n, 2);
  assert.equal(ready.jsonPath, 'data');
});

test('format detection from content', async () => {
  const cases = [
    ['{"data":[{"a":1},{"a":2}]}\n', 'json', 2],
    ['{"a":1}\n{"a":2}\n', 'jsonl', 2],
    ['{"a":1}', 'json', 1],
    ['{\n"a":1}\n', 'json', 1],
    ['a,b\n1,2\n', 'csv', 1]
  ];
  for (const [text, format, n] of cases) {
    const ready = await createEngine().load(text, 'pasted');
    assert.equal(ready.format, format, text);
    assert.equal(ready.n, n, text);
  }
});

test('invalid JSON gives a helpful error', async () => {
  await assert.rejects(createEngine().load('{bad', 'a.json'), /not valid JSON/);
});

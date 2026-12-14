import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEngine } from './helpers.mjs';

async function exported(e, fmt, cols) { const [m] = await e.send({ t: 'export', fmt, cols }); return m.blob.text(); }

test('exports only the current view, in view order', async () => {
  const e = createEngine();
  await e.load('name,age,vip\nbob,30,true\nAnn,,false\ndave,100,\nann2,30,false\n', 'x.csv');
  await e.view({ filters: [{ c: 1, kind: 'range', min: '30' }], sort: [{ c: 0, dir: 'desc' }] });
  assert.equal(await exported(e, 'csv', [0, 1]), 'name,age\r\ndave,100\r\nbob,30\r\nann2,30\r\n');
  assert.equal(await exported(e, 'tsv', [1, 0]), 'age\tname\r\n100\tdave\r\n30\tbob\r\n30\tann2\r\n');
  assert.deepEqual(JSON.parse(await exported(e, 'json', [0, 1, 2])),
    [{ name: 'dave', age: 100, vip: '' }, { name: 'bob', age: 30, vip: true }, { name: 'ann2', age: 30, vip: false }]);
  assert.equal(await exported(e, 'jsonl', [0]), '{"name":"dave"}\n{"name":"bob"}\n{"name":"ann2"}\n');
});

test('CSV export quotes only when needed', async () => {
  const e = createEngine();
  await e.load('a,b\n"x, y","say ""hi"""\n" pad",plain\n', 'q.csv');
  assert.equal(await exported(e, 'csv', [0, 1]), 'a,b\r\n"x, y","say ""hi"""\r\n" pad",plain\r\n');
});

test('JSON export restores nested values that came from JSON', async () => {
  const e = createEngine();
  await e.load('{"id":1,"tags":["a","b"],"meta":{}}\n', 'x.jsonl');
  assert.deepEqual(JSON.parse(await exported(e, 'json', [0, 1, 2])), [{ id: 1, tags: ['a', 'b'], meta: {} }]);
});

test('large exports stay valid across internal chunks', async () => {
  const e = createEngine();
  let text = 'i\n';
  for (let i = 0; i < 9000; i++) text += i + '\n';
  await e.load(text, 'b.csv');
  const json = JSON.parse(await exported(e, 'json', [0]));
  assert.equal(json.length, 9000);
  assert.equal(json[8999].i, 8999);
  const jsonl = await exported(e, 'jsonl', [0]);
  assert.equal(jsonl.split('\n').filter(Boolean).length, 9000);
  assert.ok(!jsonl.includes('\n\n'));
});

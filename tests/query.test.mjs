import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEngine } from './helpers.mjs';

const DATA = 'name,age,joined,vip\nbob,30,2024-01-05,true\nAnn,,2023-06-01,false\ncarl,9,,true\ndave,100,2025-02-02,\nann2,30,2024-01-05,false\n';

async function engine() { const e = createEngine(); await e.load(DATA, 'q.csv'); return e; }

test('number sort puts empty values last and keeps ties in file order', async () => {
  const e = await engine();
  assert.deepEqual((await e.view({ sort: [{ c: 1, dir: 'asc' }] })).rows, ['carl', 'bob', 'ann2', 'dave', 'Ann']);
});

test('multi-column sort', async () => {
  const e = await engine();
  assert.deepEqual((await e.view({ sort: [{ c: 1, dir: 'desc' }, { c: 0, dir: 'asc' }] })).rows, ['dave', 'ann2', 'bob', 'carl', 'Ann']);
});

test('text sort ignores case and orders numbers naturally', async () => {
  const e = await engine();
  assert.deepEqual((await e.view({ sort: [{ c: 0, dir: 'asc' }] })).rows, ['Ann', 'ann2', 'bob', 'carl', 'dave']);
  await e.send({ t: 'setType', c: 1, type: 'text' });
  assert.deepEqual((await e.view({ sort: [{ c: 1, dir: 'asc' }] }, [1])).rows, ['9', '30', '30', '100', '']);
});

test('search and filters', async () => {
  const e = await engine();
  const count = async (q) => (await e.view(q)).count;
  assert.equal(await count({ search: 'AN' }), 2);
  assert.equal(await count({ filters: [{ c: 1, kind: 'range', min: '10', max: '30' }] }), 2);
  assert.equal(await count({ filters: [{ c: 2, kind: 'range', min: '2024-01-05', max: '2024-01-05' }] }), 2);
  assert.equal(await count({ filters: [{ c: 3, kind: 'bool', value: 'true' }] }), 2);
  assert.equal(await count({ filters: [{ c: 3, kind: 'bool', value: 'empty' }] }), 1);
  assert.equal(await count({ filters: [{ c: 0, kind: 'text', op: 'equals', value: 'ANN' }] }), 1);
  assert.equal(await count({ filters: [{ c: 0, kind: 'text', op: 'starts', value: 'an' }] }), 2);
  assert.equal(await count({ filters: [{ c: 0, kind: 'text', op: 'not', value: 'a' }] }), 1);
  assert.equal(await count({ filters: [{ c: 1, kind: 'text', op: 'empty' }] }), 1);
  assert.equal(await count({ search: 'a', filters: [{ c: 3, kind: 'bool', value: 'false' }] }), 2);
});

test('an empty query uses the file order without building an index', async () => {
  const e = await engine();
  assert.equal((await e.view({})).count, 5);
  assert.equal(e.state.view, null);
});

test('column summary for the current view', async () => {
  const e = await engine();
  const [{ stats }] = await e.send({ t: 'stats', id: 1, c: 1 });
  assert.equal(stats.filled, 4);
  assert.equal(stats.empty, 1);
  assert.equal(stats.unique, 3);
  assert.equal(stats.min, 9);
  assert.equal(stats.max, 100);
  assert.equal(stats.median, 30);
  assert.deepEqual(stats.top[0], ['30', 2]);
  await e.view({ filters: [{ c: 1, kind: 'range', min: '30' }] });
  const [{ stats: filtered }] = await e.send({ t: 'stats', id: 2, c: 1 });
  assert.equal(filtered.count, 3);
  assert.equal(filtered.min, 30);
});

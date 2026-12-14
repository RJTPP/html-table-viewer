import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEngine } from './helpers.mjs';

test('isNum is conservative', () => {
  const { api } = createEngine();
  const cases = { '12': true, '-3.5': true, '1e5': true, '.5': true, '0': true, '0.5': true,
                  '00123': false, '12345678901234567': false, '1,000': false, 'abc': false, '': false };
  for (const [s, expected] of Object.entries(cases)) assert.equal(api.isNum(s), expected, JSON.stringify(s));
});

test('column types: mixed values stay text, empties are ignored', async () => {
  const ready = await createEngine().load(
    'n,id,d,b,mixed,empty\n1,00123,2024-01-01,true,1,\n2.5,00456,2024-02-03 10:30,FALSE,x,\n,,,,,\n', 't.csv');
  assert.deepEqual(ready.types, ['number', 'text', 'date', 'boolean', 'text', 'text']);
});

test('parseDate reads date-only values as local midnight', () => {
  const { api } = createEngine();
  assert.equal(api.parseDate('2024-03-05'), new Date(2024, 2, 5).getTime());
  assert.equal(api.parseDate('2024-03-05T10:00:00Z'), Date.UTC(2024, 2, 5, 10));
  assert.equal(api.parseDate('2024-03-05T10:00:00.123456+0700'), Date.UTC(2024, 2, 5, 3, 0, 0, 123));
});

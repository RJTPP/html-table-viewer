import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEngine, chunkedFile } from './helpers.mjs';

test('parseCSV gives the same rows wherever a chunk boundary falls', () => {
  const { api } = createEngine();
  const body = 'a,b,c\r\n1,"he said ""hi""",x\r\n2,"multi\nline, with comma",\r\n3,,"end"\n\n4,"q""",z';
  const expected = [['a', 'b', 'c'], ['1', 'he said "hi"', 'x'], ['2', 'multi\nline, with comma', ''], ['3', '', 'end'], ['4', 'q"', 'z']];
  for (let cut = 0; cut <= body.length; cut++) {
    const rows = [];
    const emit = (r) => { if (!(r.length === 1 && r[0] === '')) rows.push(r.slice()); };
    const first = body.slice(0, cut);
    const used = api.parseCSV(first, false, ',', emit);
    api.parseCSV(first.slice(used) + body.slice(cut), true, ',', emit);
    assert.deepEqual(rows, expected, `split at ${cut}`);
  }
});

test('parseCSV keeps a trailing empty field and an unterminated quote', () => {
  const { api } = createEngine();
  const rows = [];
  api.parseCSV('a,b,\n"open', true, ',', (r) => rows.push(r.slice()));
  assert.deepEqual(rows, [['a', 'b', ''], ['open']]);
});

test('detectDelimiter picks the consistent separator', () => {
  const { api } = createEngine();
  assert.equal(api.detectDelimiter('a;b;c\n1;2;3\n4;"x;y";5\n'), ';');
  assert.equal(api.detectDelimiter('a\tb,c\n1\t2,3\n4\t5\n'), '\t');
  assert.equal(api.detectDelimiter('a,b\n1,2\n'), ',');
  assert.equal(api.detectDelimiter('a|b|c\n1|2|3\n'), '|');
  assert.equal(api.detectDelimiter('single\nrow\n'), ',');
});

for (const chunk of [1, 3, 7, 64, 100000]) {
  test(`CSV file read in ${chunk}-byte chunks: BOM, CRLF, duplicate headers, ragged rows`, async () => {
    const e = createEngine();
    const text = '﻿id,name,name,score,when,ok\r\n1,"Ann, A",x,10,2024-01-02,true\r\n2,Bob,y,9.5,2023-12-31 10:00,false\r\n3,"C\r\nD",z,,2024-02-01T00:00:00Z,TRUE,extra\r\n';
    const ready = await e.load(chunkedFile(text, chunk, 't.csv'), 't.csv');
    assert.deepEqual(ready.names, ['id', 'name', 'name (2)', 'score', 'when', 'ok', 'Column 7']);
    assert.equal(ready.n, 3);
    assert.deepEqual(ready.types, ['number', 'text', 'text', 'number', 'date', 'boolean', 'text']);
    assert.equal(ready.delimiter, ',');
    assert.equal(e.state.cols[1][2], 'C\r\nD');
    assert.equal(e.state.cols[6][2], 'extra');
  });
}

test('CSV options: forced delimiter and no header row', async () => {
  const e = createEngine();
  const ready = await e.load('a;b\n1;2\n', 'x.csv', { delimiter: ';', header: false });
  assert.deepEqual(ready.names, ['Column 1', 'Column 2']);
  assert.equal(ready.n, 2);
});

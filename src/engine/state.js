'use strict';
var EMPTY_RANK = 0xFFFFFFFF;
var DISPLAY_LIMIT = 400;
var LID = 0;
var S;
var lastPost = 0;
var collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

function reset() {
  S = { names: [], nameIdx: new Map(), cols: [], n: 0, types: [], num: [], lower: [], ranks: [],
        view: null, skipped: 0, skippedLines: [], format: '', delimiter: '', jsonPath: '' };
}
reset();

function send(m, tr) { self.postMessage(m, tr || []); }

function colIndex(name) {
  var i = S.nameIdx.get(name);
  if (i === undefined) { i = S.names.length; S.names.push(name); S.nameIdx.set(name, i); S.cols.push([]); }
  return i;
}
function uniqueName(base) {
  if (!S.nameIdx.has(base)) return base;
  var k = 2;
  while (S.nameIdx.has(base + ' (' + k + ')')) k++;
  return base + ' (' + k + ')';
}
function get(c, r) { var v = S.cols[c][r]; return v === undefined ? '' : v; }

function progress(bytes, total, force) {
  var now = Date.now();
  if (!force && now - lastPost < 120) return;
  lastPost = now;
  send({ t: 'progress', n: S.n, bytes: bytes, total: total, names: S.names.slice() });
}


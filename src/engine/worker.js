/* ---------- Messages ---------- */
function estimateWidths() {
  var out = [], n = Math.min(S.n, 400);
  for (var c = 0; c < S.cols.length; c++) {
    var lens = [];
    for (var r = 0; r < n; r++) { var v = S.cols[c][r]; if (v) lens.push(Math.min(v.length, 80)); }
    lens.sort(function (a, b) { return a - b; });
    var p90 = lens.length ? lens[Math.floor(lens.length * 0.9)] : 0;
    var w = Math.max(Math.min(S.names[c].length, 28) * 7.6 + 84, p90 * 7.1 + 24);
    out.push(Math.round(Math.max(96, Math.min(340, w))));
  }
  return out;
}

async function load(m) {
  reset();
  var my = ++LID, src = m.src, name = m.name || '', opts = m.opts || {};
  var fmt = await sniff(src, name, opts);
  if (my !== LID) return;
  S.format = fmt;
  var size = typeof src === 'string' ? src.length : src.size;
  send({ t: 'start', name: name, format: fmt, size: size });
  var t0 = Date.now(), ok;
  if (fmt === 'csv') ok = await loadCSV(src, opts, my);
  else if (fmt === 'jsonl') ok = await loadJSONL(src, my);
  else ok = await loadJSON(src, my);
  if (!ok || my !== LID) return;
  progress(size, size, true);
  for (var c = 0; c < S.cols.length; c++) S.types[c] = detectType(c);
  send({ t: 'ready', n: S.n, names: S.names, types: S.types, widths: estimateWidths(), format: S.format,
         delimiter: S.delimiter, skipped: S.skipped, skippedLines: S.skippedLines, jsonPath: S.jsonPath, ms: Date.now() - t0 });
}

function rows(m) {
  var view = S.view, cnt = view ? view.length : S.n, end = Math.min(cnt, m.start + m.count), ids = [], cells = [], C = S.cols.length;
  for (var i = m.start; i < end; i++) {
    var r = view ? view[i] : i, row = new Array(C);
    ids.push(r);
    for (var c = 0; c < C; c++) {
      var v = S.cols[c][r];
      row[c] = v === undefined ? '' : (v.length > DISPLAY_LIMIT ? v.slice(0, DISPLAY_LIMIT) + '…' : v);
    }
    cells.push(row);
  }
  send({ t: 'rows', ver: m.ver, block: m.block, ids: ids, cells: cells, count: cnt });
}

async function handle(m) {
  switch (m.t) {
    case 'ping': send({ t: 'pong' }); break;
    case 'load': await load(m); break;
    case 'sample': await load({ src: sampleCSV(m.count || 25000), name: 'sample-customers.csv', opts: { format: 'csv', delimiter: ',', header: true } }); break;
    case 'query': { var t0 = Date.now(), count = query(m); send({ t: 'view', id: m.id, count: count, ms: Date.now() - t0 }); break; }
    case 'rows': rows(m); break;
    case 'cell': send({ t: 'cell', r: m.r, c: m.c, value: get(m.c, m.r), name: S.names[m.c] }); break;
    case 'stats': send({ t: 'stats', id: m.id, c: m.c, stats: stats(m.c) }); break;
    case 'setType': S.types[m.c] = m.type; S.num[m.c] = null; send({ t: 'typeSet', c: m.c, type: m.type }); break;
    case 'export': send({ t: 'export', fmt: m.fmt, blob: exportData(m.fmt, m.cols) }); break;
  }
}

self.onmessage = function (e) {
  var m = e.data;
  handle(m).catch(function (err) {
    send({ t: 'error', op: m && m.t, message: String((err && err.message) || err) });
  });
};

/* ---------- Export ---------- */
function csvEsc(v, d) {
  if (v.indexOf('"') >= 0 || v.indexOf(d) >= 0 || v.indexOf('\n') >= 0 || v.indexOf('\r') >= 0 || /^\s|\s$/.test(v))
    return '"' + v.replace(/"/g, '""') + '"';
  return v;
}
function jsonVal(v, t) {
  if (t === 'number') { var x = Number(v); if (isFinite(x) && String(x) === v) return x; }
  if (t === 'boolean') { if (v === 'true') return true; if (v === 'false') return false; }
  if (S.format !== 'csv' && (v[0] === '[' || v[0] === '{')) { try { return JSON.parse(v); } catch (e) {} }
  return v;
}
function exportData(fmt, cols) {
  var view = S.view, cnt = view ? view.length : S.n, parts = [], buf = [], i, r, j;
  var names = cols.map(function (c) { return S.names[c]; });
  if (fmt === 'csv' || fmt === 'tsv') {
    var d = fmt === 'tsv' ? '\t' : ',';
    buf.push(names.map(function (x) { return csvEsc(x, d); }).join(d));
    for (i = 0; i < cnt; i++) {
      r = view ? view[i] : i;
      var line = new Array(cols.length);
      for (j = 0; j < cols.length; j++) line[j] = csvEsc(get(cols[j], r), d);
      buf.push(line.join(d));
      if (buf.length >= 4096) { parts.push(buf.join('\r\n') + '\r\n'); buf = []; }
    }
    if (buf.length) parts.push(buf.join('\r\n') + '\r\n');
    return new Blob(parts, { type: fmt === 'tsv' ? 'text/tab-separated-values;charset=utf-8' : 'text/csv;charset=utf-8' });
  }
  var json = fmt === 'json';
  if (json) parts.push('[\n');
  for (i = 0; i < cnt; i++) {
    r = view ? view[i] : i;
    var o = {};
    for (j = 0; j < cols.length; j++) {
      var v = S.cols[cols[j]][r];
      if (v === undefined) continue;
      o[names[j]] = jsonVal(v, S.types[cols[j]]);
    }
    buf.push(JSON.stringify(o));
    if (buf.length >= 4096) { parts.push(buf.join(json ? ',\n' : '\n')); buf = []; if (json && i < cnt - 1) parts.push(',\n'); else if (!json) parts.push('\n'); }
  }
  if (buf.length) { parts.push(buf.join(json ? ',\n' : '\n')); if (!json) parts.push('\n'); }
  if (json) parts.push('\n]\n');
  return new Blob(parts, { type: json ? 'application/json' : 'application/x-ndjson' });
}


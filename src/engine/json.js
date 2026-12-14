/* ---------- JSON ---------- */
function toCell(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'object') { try { return JSON.stringify(v); } catch (e) { return String(v); } }
  return String(v);
}
function flattenInto(o, prefix, r, depth) {
  for (var k in o) {
    if (!Object.prototype.hasOwnProperty.call(o, k)) continue;
    var v = o[k], key = prefix + k;
    if (v && typeof v === 'object' && !Array.isArray(v) && depth < 4) {
      var has = false;
      for (var x in v) { if (Object.prototype.hasOwnProperty.call(v, x)) { has = true; break; } }
      if (has) { flattenInto(v, key + '.', r, depth + 1); continue; }
    }
    S.cols[colIndex(key)][r] = toCell(v);
  }
}
function addObject(o) {
  var r = S.n;
  if (o === null || typeof o !== 'object' || Array.isArray(o)) S.cols[colIndex('value')][r] = toCell(o);
  else flattenInto(o, '', r, 0);
  S.n++;
}

async function loadJSONL(src, my) {
  var carry = '', lineNo = 0, bomDone = false;
  function handle(line) {
    lineNo++;
    var s = line.trim();
    if (!s) return;
    try { addObject(JSON.parse(s)); }
    catch (e) { S.skipped++; if (S.skippedLines.length < 20) S.skippedLines.push(lineNo); }
  }
  return feed(src, function (text, isLast, bytes, total) {
    if (!bomDone && text.length) { bomDone = true; if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1); }
    var buf = carry + text, start = 0, nl;
    while ((nl = buf.indexOf('\n', start)) >= 0) { handle(buf.slice(start, nl)); start = nl + 1; }
    carry = buf.slice(start);
    if (isLast && carry) { handle(carry); carry = ''; }
    progress(bytes, total, false);
  }, my);
}

function findRows(d) {
  if (Array.isArray(d)) return d;
  if (d && typeof d === 'object') {
    for (var k in d) {
      var v = d[k];
      if (Array.isArray(v) && v.length && v[0] && typeof v[0] === 'object') { S.jsonPath = k; return v; }
    }
  }
  return [d];
}

async function loadJSON(src, my) {
  var text = typeof src === 'string' ? src : await src.text();
  if (my !== LID) return false;
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
  var data;
  try { data = JSON.parse(text); }
  catch (e) { throw new Error('This file is not valid JSON (' + e.message + '). If it has one JSON object per line, choose JSONL in Options.'); }
  text = null;
  var rows = findRows(data), size = typeof src === 'string' ? src.length : src.size;
  for (var i = 0; i < rows.length; i++) {
    addObject(rows[i]);
    if ((i & 4095) === 0) progress(size, size, false);
  }
  return true;
}


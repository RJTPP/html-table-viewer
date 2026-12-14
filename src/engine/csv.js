/* ---------- CSV ---------- */
function detectDelimiter(text) {
  var cands = [',', '\t', ';', '|'];
  var lines = [], counts = [0, 0, 0, 0], inQ = false, max = Math.min(text.length, 65536);
  for (var i = 0; i < max; i++) {
    var ch = text[i];
    if (ch === '"') { inQ = !inQ; continue; }
    if (inQ) continue;
    if (ch === '\n') { lines.push(counts); counts = [0, 0, 0, 0]; if (lines.length >= 50) break; continue; }
    var k = cands.indexOf(ch);
    if (k >= 0) counts[k]++;
  }
  if (!lines.length) lines.push(counts);
  var best = ',', bestScore = -1;
  for (var c = 0; c < cands.length; c++) {
    var freq = new Map(), mode = 0, modeN = 0;
    for (var j = 0; j < lines.length; j++) {
      var v = lines[j][c];
      if (!v) continue;
      var f = (freq.get(v) || 0) + 1; freq.set(v, f);
      if (f > modeN || (f === modeN && v > mode)) { modeN = f; mode = v; }
    }
    if (!mode) continue;
    var score = (modeN / lines.length) * 1000 + Math.min(mode, 100);
    if (score > bestScore) { bestScore = score; best = cands[c]; }
  }
  return best;
}

/* Parses complete rows from text. Returns the index where parsing stopped:
   rows that may continue in the next chunk are left unparsed unless isLast. */
function parseCSV(text, isLast, delim, emit) {
  var len = text.length, D = delim.charCodeAt(0);
  var pos = 0, rowStart = 0, row = [];
  for (;;) {
    if (pos >= len) {
      if (isLast) { if (row.length) { row.push(''); emit(row); } return len; }
      return rowStart;
    }
    var val, e, ch;
    if (text.charCodeAt(pos) === 34) {
      var p = pos + 1; val = '';
      for (;;) {
        var q = text.indexOf('"', p);
        if (q < 0) { if (isLast) { val += text.slice(p); pos = len; break; } return rowStart; }
        if (q + 1 >= len && !isLast) return rowStart;
        if (text.charCodeAt(q + 1) === 34) { val += text.slice(p, q + 1); p = q + 2; continue; }
        val += text.slice(p, q); pos = q + 1; break;
      }
      e = pos;
      while (e < len) { ch = text.charCodeAt(e); if (ch === D || ch === 10 || ch === 13) break; e++; }
      if (e >= len && !isLast) return rowStart;
      if (e > pos) val += text.slice(pos, e);
      pos = e;
    } else {
      e = pos;
      while (e < len) { ch = text.charCodeAt(e); if (ch === D || ch === 10 || ch === 13) break; e++; }
      if (e >= len && !isLast) return rowStart;
      val = text.slice(pos, e); pos = e;
    }
    row.push(val);
    if (pos >= len) { emit(row); return len; }
    var t = text.charCodeAt(pos);
    if (t === D) {
      pos++;
      if (pos >= len) { if (isLast) { row.push(''); emit(row); return len; } return rowStart; }
      continue;
    }
    if (t === 13) {
      if (pos + 1 >= len && !isLast) return rowStart;
      pos += text.charCodeAt(pos + 1) === 10 ? 2 : 1;
    } else pos++;
    emit(row); row = []; rowStart = pos;
  }
}

function setHeader(row) {
  for (var i = 0; i < row.length; i++) {
    var h = row[i].trim() || ('Column ' + (i + 1));
    colIndex(uniqueName(h));
  }
}

async function loadCSV(src, opts, my) {
  var carry = '', bomDone = false, delim = null, headerDone = !opts.header;
  function emit(row) {
    if (row.length === 1 && row[0] === '') return;
    if (!headerDone) { headerDone = true; setHeader(row); return; }
    var r = S.n;
    for (var i = 0; i < row.length; i++) {
      if (i >= S.cols.length) colIndex(uniqueName('Column ' + (i + 1)));
      S.cols[i][r] = row[i];
    }
    S.n++;
  }
  return feed(src, function (text, isLast, bytes, total) {
    if (!bomDone && text.length) { bomDone = true; if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1); }
    var buf = carry + text;
    if (delim === null) {
      if (!isLast && buf.length < 65536) { carry = buf; return; }
      delim = (opts.delimiter && opts.delimiter !== 'auto') ? opts.delimiter : detectDelimiter(buf);
      S.delimiter = delim;
    }
    var used = parseCSV(buf, isLast, delim, emit);
    carry = used < buf.length ? buf.slice(used) : '';
    progress(bytes, total, false);
  }, my);
}


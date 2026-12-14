/* ---------- Stats ---------- */
function stats(c) {
  var view = S.view, cnt = view ? view.length : S.n, col = S.cols[c], t = S.types[c];
  var empty = 0, freq = new Map(), capped = false, CAP = 200000;
  var useNum = t === 'number' || t === 'date';
  var nk = useNum ? numKey(c) : null, vals = useNum ? new Float64Array(cnt) : null, m = 0, sum = 0;
  var minLen = Infinity, maxLen = 0, totLen = 0;
  for (var i = 0; i < cnt; i++) {
    var r = view ? view[i] : i, v = col[r];
    if (v === undefined || v === '') { empty++; continue; }
    var f = freq.get(v);
    if (f !== undefined) freq.set(v, f + 1);
    else if (freq.size < CAP) freq.set(v, 1);
    else capped = true;
    var len = v.length; totLen += len; if (len < minLen) minLen = len; if (len > maxLen) maxLen = len;
    if (useNum) { var x = nk[r]; if (x === x) { vals[m++] = x; sum += x; } }
  }
  var filled = cnt - empty;
  var top = [];
  freq.forEach(function (count, value) {
    if (top.length < 8) { top.push([value, count]); if (top.length === 8) top.sort(function (a, b) { return b[1] - a[1]; }); return; }
    if (count > top[7][1]) { top[7] = [value, count]; top.sort(function (a, b) { return b[1] - a[1]; }); }
  });
  top.sort(function (a, b) { return b[1] - a[1]; });
  top = top.map(function (p) { return [p[0].length > 200 ? p[0].slice(0, 200) + '…' : p[0], p[1]]; });
  var out = { count: cnt, empty: empty, filled: filled, unique: freq.size, capped: capped, top: top,
              minLen: filled ? minLen : 0, maxLen: maxLen, avgLen: filled ? totLen / filled : 0 };
  if (useNum && m) {
    var sv = vals.subarray(0, m).sort();
    out.min = sv[0]; out.max = sv[m - 1]; out.mean = sum / m;
    out.median = m % 2 ? sv[(m - 1) / 2] : (sv[m / 2 - 1] + sv[m / 2]) / 2;
    out.invalid = filled - m;
    var bins = 24, h = new Array(bins).fill(0), span = out.max - out.min;
    if (span > 0) { for (var j = 0; j < m; j++) { var b = Math.floor((sv[j] - out.min) / span * bins); if (b >= bins) b = bins - 1; h[b]++; } }
    else h[0] = m;
    out.hist = h;
  } else if (useNum) { out.invalid = filled; }
  return out;
}


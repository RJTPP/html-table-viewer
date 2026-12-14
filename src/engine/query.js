/* ---------- Query ---------- */
function rangeBound(type, s, isMax) {
  if (s === undefined || s === null || String(s).trim() === '') return NaN;
  s = String(s).trim();
  if (type === 'date') {
    var d = parseDate(s);
    if (isMax && s.length === 10 && d === d) d += 86399999;
    return d;
  }
  return RE_NUM.test(s) ? Number(s) : NaN;
}
function makeTest(f) {
  var c = f.c;
  if (c < 0 || c >= S.cols.length) return null;
  if (f.kind === 'text') {
    var lk = lowerKey(c), val = String(f.value || '').toLowerCase();
    if (f.op === 'empty') return function (r) { return !lk[r] || !lk[r].trim(); };
    if (f.op === 'notempty') return function (r) { return !!(lk[r] && lk[r].trim()); };
    if (!val) return null;
    if (f.op === 'equals') return function (r) { return lk[r] === val; };
    if (f.op === 'not') return function (r) { return !(lk[r] && lk[r].indexOf(val) >= 0); };
    if (f.op === 'starts') return function (r) { return !!lk[r] && lk[r].lastIndexOf(val, 0) === 0; };
    return function (r) { return !!lk[r] && lk[r].indexOf(val) >= 0; };
  }
  if (f.kind === 'bool') {
    var bk = numKey(c);
    if (f.value === 'true') return function (r) { return bk[r] === 1; };
    if (f.value === 'false') return function (r) { return bk[r] === 0; };
    if (f.value === 'empty') return function (r) { return bk[r] !== bk[r]; };
    return null;
  }
  if (f.kind === 'range') {
    var nk = numKey(c), lo = rangeBound(S.types[c], f.min, false), hi = rangeBound(S.types[c], f.max, true);
    var hasLo = lo === lo, hasHi = hi === hi;
    if (!hasLo && !hasHi) return null;
    return function (r) { var v = nk[r]; if (v !== v) return false; return (!hasLo || v >= lo) && (!hasHi || v <= hi); };
  }
  return null;
}
function sortIdx(idx, sort) {
  var keys = [];
  for (var i = 0; i < sort.length; i++) {
    var c = sort[i].c;
    if (c < 0 || c >= S.cols.length) continue;
    var numeric = isNumeric(S.types[c]);
    keys.push({ k: numeric ? numKey(c) : rankKey(c), num: numeric, dir: sort[i].dir === 'desc' ? -1 : 1 });
  }
  if (!keys.length) return idx;
  var K = keys.length;
  idx.sort(function (a, b) {
    for (var j = 0; j < K; j++) {
      var key = keys[j], x = key.k[a], y = key.k[b];
      if (key.num) {
        var xn = x !== x, yn = y !== y;
        if (xn || yn) { if (xn && yn) continue; return xn ? 1 : -1; }
      } else {
        var xe = x === EMPTY_RANK, ye = y === EMPTY_RANK;
        if (xe || ye) { if (xe && ye) continue; return xe ? 1 : -1; }
      }
      if (x !== y) return x < y ? -key.dir : key.dir;
    }
    return a - b;
  });
  return idx;
}
function query(q) {
  var n = S.n, tests = [], r, i;
  if (q.search) {
    var s = String(q.search).toLowerCase(), lows = [];
    for (i = 0; i < S.cols.length; i++) lows.push(lowerKey(i));
    var L = lows.length;
    tests.push(function (r) { for (var c = 0; c < L; c++) { var v = lows[c][r]; if (v && v.indexOf(s) >= 0) return true; } return false; });
  }
  var filters = q.filters || [];
  for (i = 0; i < filters.length; i++) { var t = makeTest(filters[i]); if (t) tests.push(t); }
  var sort = q.sort || [];
  if (!tests.length && !sort.length) { S.view = null; return n; }
  var idx;
  if (tests.length) {
    var tmp = new Uint32Array(n), k = 0, T = tests.length;
    outer: for (r = 0; r < n; r++) {
      for (i = 0; i < T; i++) if (!tests[i](r)) continue outer;
      tmp[k++] = r;
    }
    idx = tmp.slice(0, k);
  } else {
    idx = new Uint32Array(n);
    for (r = 0; r < n; r++) idx[r] = r;
  }
  if (sort.length) sortIdx(idx, sort);
  S.view = idx;
  return idx.length;
}


/* ---------- Types and sort keys ---------- */
var RE_NUM = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/;
var RE_LEADZERO = /^[-+]?0\d/;
var RE_DATE = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;
var RE_BOOL = /^(?:true|false)$/i;

function isNum(s) {
  if (!RE_NUM.test(s) || RE_LEADZERO.test(s)) return false;
  if (!/[.eE]/.test(s) && s.replace(/^[-+]/, '').length > 15) return false;
  return true;
}
function parseDate(s) {
  var t = s.length === 10 ? s + 'T00:00' : s.replace(' ', 'T');
  t = t.replace(/(\.\d{3})\d+/, '$1').replace(/([+-]\d{2})(\d{2})$/, '$1:$2');
  return Date.parse(t);
}
function detectType(c) {
  var col = S.cols[c], n = S.n, num = true, date = true, bool = true, seen = 0;
  for (var r = 0; r < n; r++) {
    var v = col[r];
    if (v === undefined || v === '') continue;
    v = v.trim();
    if (!v) continue;
    seen++;
    if (num && !isNum(v)) num = false;
    if (date && !RE_DATE.test(v)) date = false;
    if (bool && !RE_BOOL.test(v)) bool = false;
    if (!num && !date && !bool) return 'text';
  }
  if (!seen) return 'text';
  if (bool) return 'boolean';
  if (num) return 'number';
  if (date) return 'date';
  return 'text';
}
function numKey(c) {
  if (S.num[c]) return S.num[c];
  var n = S.n, a = new Float64Array(n), col = S.cols[c], t = S.types[c];
  for (var r = 0; r < n; r++) {
    var v = col[r];
    if (v === undefined || v === '') { a[r] = NaN; continue; }
    v = v.trim();
    if (!v) { a[r] = NaN; continue; }
    if (t === 'number') a[r] = RE_NUM.test(v) ? Number(v) : NaN;
    else if (t === 'date') a[r] = parseDate(v);
    else if (t === 'boolean') { var l = v.toLowerCase(); a[r] = l === 'true' ? 1 : l === 'false' ? 0 : NaN; }
    else a[r] = NaN;
  }
  S.num[c] = a;
  return a;
}
function rankKey(c) {
  if (S.ranks[c]) return S.ranks[c];
  var col = S.cols[c], n = S.n, uniq = new Map(), r, v;
  for (r = 0; r < n; r++) { v = col[r]; if (v !== undefined && v !== '' && !uniq.has(v)) uniq.set(v, 0); }
  var keys = Array.from(uniq.keys());
  keys.sort(collator.compare);
  for (var i = 0; i < keys.length; i++) uniq.set(keys[i], i);
  var a = new Uint32Array(n);
  for (r = 0; r < n; r++) { v = col[r]; a[r] = (v === undefined || v === '') ? EMPTY_RANK : uniq.get(v); }
  S.ranks[c] = a;
  return a;
}
function lowerKey(c) {
  if (S.lower[c]) return S.lower[c];
  var col = S.cols[c], n = S.n, a = new Array(n);
  for (var r = 0; r < n; r++) { var v = col[r]; a[r] = v ? v.toLowerCase() : ''; }
  S.lower[c] = a;
  return a;
}
function isNumeric(t) { return t === 'number' || t === 'date' || t === 'boolean'; }


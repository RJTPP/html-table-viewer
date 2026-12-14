/* ---------- State ---------- */
var st = {
  loaded: false, loading: false, source: null, sourceName: '', opts: { format: 'auto', delimiter: 'auto', header: true },
  name: '', format: '', delimiter: '', jsonPath: '', n: 0, count: 0, cols: [], order: [],
  sort: [], filters: {}, search: '', ver: 0, qid: 0, querying: false,
  blocks: new Map(), pending: new Set(), sel: { row: -1, c: -1 }, panel: null, statsId: 0,
  loadStart: 0, loadMs: 0, queryMs: 0, skipped: 0, skippedLines: []
};
var layoutKey = '';

function fmtInt(n) { return Number(n).toLocaleString(); }
function fmtNum(x) {
  if (!isFinite(x)) return String(x);
  var a = Math.abs(x);
  if (a !== 0 && (a >= 1e15 || a < 1e-4)) return x.toExponential(3);
  return x.toLocaleString(undefined, { maximumFractionDigits: a >= 100 ? 2 : 4 });
}
function fmtDate(ms, withTime) {
  if (!isFinite(ms)) return '';
  var d = new Date(ms), p = function (n) { return String(n).padStart(2, '0'); };
  var s = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  if (withTime && (d.getHours() || d.getMinutes() || d.getSeconds())) s += ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  return s;
}
function fmtBytes(b) { if (b < 1024) return b + ' B'; if (b < 1048576) return (b / 1024).toFixed(1) + ' KB'; if (b < 1073741824) return (b / 1048576).toFixed(1) + ' MB'; return (b / 1073741824).toFixed(2) + ' GB'; }
function h(tag, attrs, kids) {
  var el = document.createElement(tag);
  if (attrs) for (var k in attrs) {
    var v = attrs[k];
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'html') el.innerHTML = v; /* only used with constant icon markup */
    else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
    else if (k === 'style') el.style.cssText = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  if (kids) for (var i = 0; i < kids.length; i++) { var c = kids[i]; if (c === null || c === undefined || c === false) continue; el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); }
  return el;
}
function debounce(fn, ms) { var t; return function () { var a = arguments, self = this; clearTimeout(t); t = setTimeout(function () { fn.apply(self, a); }, ms); }; }
var toastTimer;
function toast(msg) { E.toast.textContent = msg; E.toast.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(function () { E.toast.hidden = true; }, 2200); }
function copyText(text) {
  function fallbackCopy() {
    var ta = h('textarea', { style: 'position:fixed;opacity:0;left:-9999px' }); ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast('Copied'); } catch (e) { toast('Copy failed'); }
    ta.remove();
  }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast('Copied'); }, fallbackCopy);
  else fallbackCopy();
}
function download(blob, name) {
  var url = URL.createObjectURL(blob), a = h('a', { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 15000);
}
function baseName() { return (st.name || 'data').replace(/\.[^./]+$/, '') || 'data'; }


/* ---------- Header interactions ---------- */
var menuCol = -1;
E.ghead.addEventListener('click', function (e) {
  var t = e.target.closest('[data-act]'); if (!t) return;
  var act = t.getAttribute('data-act'), hc = t.closest('.hc'), c = hc && hc.dataset.c ? +hc.dataset.c : -1;
  if (act === 'unsort') { if (st.sort.length) { st.sort = []; headSig = ''; runQuery(); } }
  else if (act === 'sort') toggleSort(c, e.shiftKey);
  else if (act === 'menu') { e.stopPropagation(); if (menuCol === c) closePopover(); else openColumnMenu(c, t); }
});
var lastResizeDown = { t: 0, c: -1 };
E.ghead.addEventListener('pointerdown', function (e) {
  var t = e.target.closest('[data-act="resize"]'); if (!t || e.button > 0) return;
  e.preventDefault();
  var c = +t.closest('.hc').dataset.c, startX = e.clientX, startW = st.cols[c].width, moved = false, now = Date.now();
  if (now - lastResizeDown.t < 450 && lastResizeDown.c === c) { lastResizeDown = { t: 0, c: -1 }; autoFit(c); return; }
  lastResizeDown = { t: now, c: c };
  t.classList.add('active'); document.body.classList.add('resizing');
  function move(ev) {
    if (!moved && Math.abs(ev.clientX - startX) < 3) return;
    moved = true; st.cols[c].width = Math.max(48, Math.min(1200, startW + ev.clientX - startX)); render();
  }
  function up() {
    document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
    document.body.classList.remove('resizing'); t.classList.remove('active');
    if (moved) { lastResizeDown = { t: 0, c: -1 }; headSig = ''; layoutChanged(); }
  }
  document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
});
var measureCtx = null;
function autoFit(c) {
  var col = st.cols[c]; if (!col) return;
  if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
  var cs = getComputedStyle(document.body);
  measureCtx.font = '600 12px ' + cs.fontFamily;
  var max = measureCtx.measureText(col.name).width + 74;
  measureCtx.font = '12.5px ' + cs.fontFamily;
  var seen = 0;
  st.blocks.forEach(function (blk) {
    for (var i = 0; i < blk.cells.length && seen < 3000; i++, seen++) {
      var v = blk.cells[i][c]; if (!v) continue;
      if (v.length > 120) v = v.slice(0, 120);
      var w = measureCtx.measureText(v).width + 24; if (w > max) max = w;
    }
  });
  col.width = Math.round(Math.max(56, Math.min(640, max)));
  headSig = ''; layoutChanged();
}


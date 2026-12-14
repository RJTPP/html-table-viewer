/* ---------- Selection & keyboard ---------- */
function clampSel() {
  if (st.sel.row >= st.count) st.sel.row = st.count - 1;
  var vis = visibleCols();
  if (st.sel.c >= 0 && vis.indexOf(st.sel.c) < 0) st.sel.c = vis.length ? vis[0] : -1;
  if (st.sel.row < 0 || st.sel.c < 0) st.sel = { row: -1, c: -1 };
}
function selectCell(row, c) {
  if (row < 0 || row >= st.count || c === undefined || c < 0) return;
  st.sel = { row: row, c: c };
  ensureVisible(row, c);
  scheduleRender(); updateStatusLeft();
  if (st.panel && st.panel.type === 'cell') showCell();
}
function ensureVisible(row, c) {
  var grid = E.grid, vh = grid.clientHeight - HEAD_H;
  if (st.count * ROW_H <= MAX_SCROLL_H) {
    var y = row * ROW_H;
    if (y < grid.scrollTop) grid.scrollTop = y;
    else if (y + ROW_H > grid.scrollTop + vh) grid.scrollTop = y + ROW_H - vh;
  } else {
    var win = rowWindow();
    if (row < win.first || row >= win.first + win.rows - 1) {
      var maxS = Math.max(1, HEAD_H + MAX_SCROLL_H - grid.clientHeight);
      grid.scrollTop = Math.max(0, (row - Math.floor(win.rows / 2)) / Math.max(1, st.count - win.rows + 1) * maxS);
    }
  }
  var g = geometry(), col = st.cols[c];
  if (!col || col.pinned) return;
  var x = g.pinnedW;
  for (var i = g.pinnedN; i < g.vis.length && g.vis[i] !== c; i++) x += st.cols[g.vis[i]].width;
  var viewL = grid.scrollLeft + g.pinnedW, viewR = grid.scrollLeft + grid.clientWidth;
  if (x < viewL) grid.scrollLeft = x - g.pinnedW;
  else if (x + col.width > viewR) grid.scrollLeft = Math.min(x - g.pinnedW, x + col.width - grid.clientWidth);
}
/* Rows are rebuilt on every render, so a native dblclick can be lost between the two clicks.
   Double-clicks are detected here from the click timing and position instead. */
var lastCellClick = { t: 0, row: -1, c: -1, x: 0, y: 0 };
E.gbody.addEventListener('click', function (e) {
  var cell = e.target.closest('.gc'); if (!cell) return;
  var rowEl = cell.parentElement, r = +rowEl.dataset.i, isIdx = cell.classList.contains('idx');
  var c = isIdx ? (st.sel.c >= 0 ? st.sel.c : visibleCols()[0]) : +cell.dataset.c;
  var now = Date.now(), L = lastCellClick;
  var dbl = !isIdx && now - L.t < 450 && L.row === r && L.c === c && Math.abs(e.clientX - L.x) < 6 && Math.abs(e.clientY - L.y) < 6;
  lastCellClick = dbl ? { t: 0, row: -1, c: -1, x: 0, y: 0 } : { t: now, row: r, c: c, x: e.clientX, y: e.clientY };
  selectCell(r, c);
  E.grid.focus({ preventScroll: true });
  if (dbl) openPanel({ type: 'cell' });
});
var pendingCopy = null;
function copySelected() {
  var r = getRow(st.sel.row); if (!r) return;
  var shown = r.cells[st.sel.c] || '';
  /* Copy straight away when the cached value is complete, so the copy stays inside the key press (Safari needs this). */
  if (!(shown.length > 400 && shown.slice(-1) === '…')) { copyText(shown); return; }
  pendingCopy = { r: r.id, c: st.sel.c };
  engine.send({ t: 'cell', r: r.id, c: st.sel.c });
}
E.grid.addEventListener('keydown', function (e) {
  if (!st.loaded || !st.count) return;
  var vis = visibleCols(); if (!vis.length) return;
  var row = st.sel.row, ci = vis.indexOf(st.sel.c), page = Math.max(1, Math.floor((E.grid.clientHeight - HEAD_H) / ROW_H) - 1);
  if (row < 0 || ci < 0) {
    if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Enter', 'Home', 'End', 'PageDown', 'PageUp'].indexOf(e.key) >= 0) { e.preventDefault(); selectCell(Math.min(st.count - 1, rowWindow().first), vis[0]); }
    return;
  }
  var mod = e.metaKey || e.ctrlKey;
  switch (e.key) {
    case 'ArrowDown': e.preventDefault(); selectCell(mod ? st.count - 1 : Math.min(st.count - 1, row + 1), st.sel.c); break;
    case 'ArrowUp': e.preventDefault(); selectCell(mod ? 0 : Math.max(0, row - 1), st.sel.c); break;
    case 'ArrowRight': e.preventDefault(); selectCell(row, vis[mod ? vis.length - 1 : Math.min(vis.length - 1, ci + 1)]); break;
    case 'ArrowLeft': e.preventDefault(); selectCell(row, vis[mod ? 0 : Math.max(0, ci - 1)]); break;
    case 'Tab': if (!e.shiftKey && ci < vis.length - 1) { e.preventDefault(); selectCell(row, vis[ci + 1]); } else if (e.shiftKey && ci > 0) { e.preventDefault(); selectCell(row, vis[ci - 1]); } break;
    case 'PageDown': e.preventDefault(); selectCell(Math.min(st.count - 1, row + page), st.sel.c); break;
    case 'PageUp': e.preventDefault(); selectCell(Math.max(0, row - page), st.sel.c); break;
    case 'Home': e.preventDefault(); if (mod) selectCell(0, vis[0]); else selectCell(row, vis[0]); break;
    case 'End': e.preventDefault(); if (mod) selectCell(st.count - 1, vis[vis.length - 1]); else selectCell(row, vis[vis.length - 1]); break;
    case 'Enter': case ' ': e.preventDefault(); openPanel({ type: 'cell' }); break;
    case 'c': case 'C': if (mod && !window.getSelection().toString()) { e.preventDefault(); copySelected(); } break;
  }
});


/* ---------- Row blocks ---------- */
function getRow(i) {
  var b = Math.floor(i / BLOCK), blk = st.blocks.get(b);
  if (!blk) return null;
  var k = i - b * BLOCK;
  if (k >= blk.ids.length) return null;
  return { id: blk.ids[k], cells: blk.cells[k] };
}
function need(b) {
  var key = st.ver + ':' + b;
  if (st.pending.has(key)) return;
  st.pending.add(key);
  engine.send({ t: 'rows', ver: st.ver, block: b, start: b * BLOCK, count: BLOCK });
}
function onRows(m) {
  if (m.ver !== st.ver) return;
  st.pending.delete(m.ver + ':' + m.block);
  st.blocks.delete(m.block);
  st.blocks.set(m.block, { ids: m.ids, cells: m.cells, count: m.count });
  if (st.blocks.size > MAX_BLOCKS) {
    var it = st.blocks.keys();
    while (st.blocks.size > MAX_BLOCKS) { var k = it.next().value; if (k === undefined) break; if (k !== m.block) st.blocks.delete(k); }
  }
  scheduleRender();
}
function invalidatePartialBlocks() {
  st.blocks.forEach(function (blk, b) { if (blk.ids.length < BLOCK && blk.count < st.count) st.blocks.delete(b); });
}

/* ---------- Rendering ---------- */
var rafId = 0, headSig = '';
function scheduleRender() { if (!rafId) rafId = requestAnimationFrame(render); }
function totalBodyH() { return Math.min(st.count * ROW_H, MAX_SCROLL_H); }
function geometry() {
  var vis = visibleCols(), idxW = idxWidth(), pinnedW = idxW, totalW = idxW, lefts = {}, pinnedN = 0;
  for (var i = 0; i < vis.length; i++) {
    var col = st.cols[vis[i]];
    if (col.pinned) { lefts[vis[i]] = pinnedW; pinnedW += col.width; pinnedN++; }
    totalW += col.width;
  }
  return { vis: vis, idxW: idxW, pinnedW: pinnedW, totalW: totalW, lefts: lefts, pinnedN: pinnedN };
}
function visibleRange(g) {
  var sl = E.grid.scrollLeft, vw = E.grid.clientWidth, x = g.pinnedW, start = -1, end = -1, spacer = 0;
  for (var i = g.pinnedN; i < g.vis.length; i++) {
    var w = st.cols[g.vis[i]].width;
    if (x + w <= sl + g.pinnedW) { spacer += w; x += w; continue; }
    if (x >= sl + vw) break;
    if (start < 0) start = i;
    end = i; x += w;
  }
  return { start: start, end: end, spacer: spacer };
}
function rowWindow() {
  var vh = Math.max(0, E.grid.clientHeight - HEAD_H), visibleRows = Math.ceil(vh / ROW_H) + 1;
  var bodyH = st.count * ROW_H, top = E.grid.scrollTop, first, offset;
  if (bodyH <= MAX_SCROLL_H) { first = Math.floor(top / ROW_H); offset = HEAD_H + first * ROW_H; }
  else {
    var maxS = Math.max(1, HEAD_H + MAX_SCROLL_H - E.grid.clientHeight);
    first = Math.round(Math.min(1, top / maxS) * Math.max(0, st.count - visibleRows + 1));
    offset = top + HEAD_H;
  }
  first = Math.max(0, Math.min(first, Math.max(0, st.count - 1)));
  return { first: first, last: Math.min(st.count, first + visibleRows + 1), offset: offset, rows: visibleRows };
}
function render() {
  rafId = 0;
  if (!st.loaded) return;
  var g = geometry(), range = visibleRange(g), win = rowWindow();
  E.inner.style.width = g.totalW + 'px';
  E.inner.style.height = (HEAD_H + totalBodyH()) + 'px';
  E.grid.setAttribute('aria-rowcount', String(st.count + 1));
  E.grid.setAttribute('aria-colcount', String(g.vis.length + 1));
  var sig = [g.totalW, range.start, range.end, range.spacer, g.vis.join(','), st.sort.map(function (s) { return s.c + s.dir; }).join(','), Object.keys(st.filters).filter(function (k) { return filterActive(st.filters[k]); }).join(','), st.cols.map(function (c) { return c.type + c.width; }).join(','), menuCol].join('|');
  if (sig !== headSig) { headSig = sig; renderHead(g, range); }
  renderBody(g, range, win);
}
function pinCls(c, g) {
  var col = st.cols[c];
  if (!col.pinned) return '';
  return g.vis.indexOf(c) === g.pinnedN - 1 ? ' pin pin-edge' : ' pin';
}
function renderHead(g, range) {
  var frag = document.createDocumentFragment();
  var idx = h('div', { class: 'hc idx' + (g.pinnedN ? '' : ' pin-edge'), style: 'width:' + g.idxW + 'px', title: 'Original row number. Click to restore file order.', role: 'columnheader', 'data-act': 'unsort' }, ['#']);
  frag.appendChild(idx);
  function head(c) {
    var col = st.cols[c], si = st.sort.findIndex(function (s) { return s.c === c; });
    var style = 'width:' + col.width + 'px' + (col.pinned ? ';left:' + g.lefts[c] + 'px' : '');
    var kids = [
      h('span', { class: 'ty', title: TYPE_NAME[col.type] || 'Detecting type…', text: TYPE_GLYPH[col.type] || '·' }),
      h('span', { class: 'hn', 'data-act': 'sort', title: col.name + ' — click to sort, Shift+click to add to sort', text: col.name })
    ];
    if (filterActive(st.filters[c])) kids.push(h('span', { class: 'fi', title: 'Filtered' }));
    if (si >= 0) kids.push(h('span', { class: 'so', title: st.sort[si].dir === 'asc' ? 'Ascending' : 'Descending' }, [st.sort[si].dir === 'asc' ? '↑' : '↓', st.sort.length > 1 ? String(si + 1) : '']));
    kids.push(h('button', { class: 'hm' + (menuCol === c ? ' open' : ''), 'data-act': 'menu', 'aria-label': 'Column options for ' + col.name, title: 'Column options', html: ICON.more }));
    kids.push(h('span', { class: 'rz', 'data-act': 'resize', title: 'Drag to resize · double-click to fit' }));
    return h('div', { class: 'hc' + pinCls(c, g), style: style, 'data-c': String(c), role: 'columnheader', 'aria-sort': si >= 0 ? (st.sort[si].dir === 'asc' ? 'ascending' : 'descending') : null }, kids);
  }
  for (var i = 0; i < g.pinnedN; i++) frag.appendChild(head(g.vis[i]));
  if (range.spacer) frag.appendChild(h('div', { class: 'gspace', style: 'width:' + range.spacer + 'px' }));
  if (range.start >= 0) for (var j = range.start; j <= range.end; j++) frag.appendChild(head(g.vis[j]));
  E.ghead.style.width = g.totalW + 'px';
  E.ghead.replaceChildren(frag);
}
function renderBody(g, range, win) {
  var frag = document.createDocumentFragment(), missing = new Set();
  var cols = [];
  for (var i = 0; i < g.pinnedN; i++) cols.push(g.vis[i]);
  var unpinned = [];
  if (range.start >= 0) for (var j = range.start; j <= range.end; j++) unpinned.push(g.vis[j]);
  for (var r = win.first; r < win.last; r++) {
    var row = getRow(r), selRow = r === st.sel.row;
    if (!row) missing.add(Math.floor(r / BLOCK));
    var el = document.createElement('div');
    el.className = 'grow' + (row ? '' : ' ph') + (selRow ? ' selrow' : '');
    el.setAttribute('role', 'row'); el.setAttribute('aria-rowindex', String(r + 2));
    el.dataset.i = String(r);
    var idx = document.createElement('div');
    idx.className = 'gc idx' + (g.pinnedN ? '' : ' pin-edge');
    idx.style.width = g.idxW + 'px';
    idx.textContent = row ? String(row.id + 1) : '';
    el.appendChild(idx);
    for (var a = 0; a < cols.length; a++) el.appendChild(cellEl(cols[a], row, selRow, g, true));
    if (range.spacer) { var sp = document.createElement('div'); sp.className = 'gspace'; sp.style.width = range.spacer + 'px'; el.appendChild(sp); }
    for (var b = 0; b < unpinned.length; b++) el.appendChild(cellEl(unpinned[b], row, selRow, g, false));
    frag.appendChild(el);
  }
  E.gbody.style.top = win.offset + 'px';
  E.gbody.style.width = g.totalW + 'px';
  E.gbody.replaceChildren(frag);
  missing.forEach(need);
  if (st.sel.row >= 0) updateStatusLeft();
}
function cellEl(c, row, selRow, g, pinned) {
  var col = st.cols[c], d = document.createElement('div');
  d.className = 'gc' + (col.type === 'number' ? ' num' : '') + (pinned ? pinCls(c, g) : '') + (selRow && st.sel.c === c ? ' sel' : '');
  d.style.width = col.width + 'px';
  if (pinned) d.style.left = g.lefts[c] + 'px';
  d.dataset.c = String(c);
  d.setAttribute('role', 'gridcell');
  if (row) { var v = row.cells[c]; if (v) { d.textContent = v.indexOf('\n') >= 0 || v.indexOf('\r') >= 0 ? v.replace(/\r\n|\r|\n/g, ' ⏎ ') : v; if (v.length > 30) d.title = v.length > 600 ? v.slice(0, 600) + '…' : v; } }
  return d;
}
E.grid.addEventListener('scroll', function () { closePopover(); scheduleRender(); }, { passive: true });
if (window.ResizeObserver) new ResizeObserver(function () { headSig = ''; scheduleRender(); }).observe(E.grid);
window.addEventListener('resize', function () { closePopover(); headSig = ''; scheduleRender(); });


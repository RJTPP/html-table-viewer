/* ---------- Loading ---------- */
function loadSource(src, name, opts) {
  closePopover();
  st.source = src; st.sourceName = name;
  st.opts = Object.assign({ format: 'auto', delimiter: 'auto', header: true }, opts || {});
  startLoading();
  engine.send({ t: 'load', src: src, name: name, opts: st.opts });
}
function startLoading() {
  st.loaded = true; st.loading = true; st.n = 0; st.count = 0; st.cols = []; st.order = [];
  st.sort = []; st.filters = {}; st.search = ''; E.search.value = ''; st.ver = 0; st.qid = 0;
  st.blocks.clear(); st.pending.clear(); st.sel = { row: -1, c: -1 }; st.loadStart = performance.now();
  st.skipped = 0; st.skippedLines = []; layoutKey = '';
  closePanel();
  E.empty.hidden = true; E.gridwrap.hidden = false; E.toolbar.hidden = false; E.statusbar.hidden = false; E.fileinfo.hidden = false;
  E.warn.hidden = true; E.nomatch.hidden = true;
  E.progress.hidden = false; E.progress.classList.add('indeterminate'); E.progressBar.style.width = '';
  E.search.disabled = true; E.exportBtn.disabled = true; E.columnsBtn.disabled = true; E.importBtn.disabled = true;
  E.hiddenBadge.hidden = true;
  E.grid.scrollTop = 0; E.grid.scrollLeft = 0;
  E.fname.textContent = st.sourceName || 'Untitled';
  E.fmeta.textContent = 'Loading…';
  renderChips(); updateCount(); headSig = ''; scheduleRender();
}
function syncCols(names, types, widths) {
  for (var i = st.cols.length; i < names.length; i++) {
    var w = widths ? widths[i] : 140;
    st.cols.push({ name: names[i], type: types ? types[i] : null, width: w, defaultWidth: w, hidden: false, pinned: false });
    st.order.push(i);
  }
  if (types) st.cols.forEach(function (c, i) { c.type = types[i]; });
  if (widths) st.cols.forEach(function (c, i) { c.defaultWidth = widths[i]; c.width = widths[i]; });
}
function describeSource() {
  var parts = [FORMAT_NAME[st.format] || st.format];
  if (st.format === 'csv' && st.delimiter) parts.push(DELIM_NAME[st.delimiter] || JSON.stringify(st.delimiter));
  if (st.jsonPath) parts.push('rows from "' + st.jsonPath + '"');
  parts.push(fmtInt(st.n) + ' rows × ' + fmtInt(st.cols.length) + ' columns');
  return parts.join(' · ');
}

engine.on(function (m) {
  switch (m.t) {
    case 'start':
      st.format = m.format; st.name = m.name || st.sourceName;
      E.fname.textContent = st.name || 'Untitled';
      E.fmeta.textContent = (FORMAT_NAME[m.format] || m.format) + ' · ' + fmtBytes(m.size) + ' · loading…';
      break;
    case 'progress':
      if (!st.loading) break;
      if (m.names.length !== st.cols.length) { syncCols(m.names, null, null); headSig = ''; }
      st.n = m.n; st.count = m.n;
      invalidatePartialBlocks();
      if (m.total) { E.progress.classList.remove('indeterminate'); E.progressBar.style.width = Math.min(100, m.bytes / m.total * 100).toFixed(1) + '%'; }
      E.fmeta.textContent = (FORMAT_NAME[st.format] || '') + ' · ' + fmtInt(m.n) + ' rows · ' + (m.total ? Math.floor(m.bytes / m.total * 100) + '%' : 'loading…');
      updateCount(); scheduleRender();
      break;
    case 'ready': onReady(m); break;
    case 'view':
      if (m.id !== st.qid) break;
      st.querying = false; st.ver = m.id; st.count = m.count; st.queryMs = m.ms;
      st.blocks.clear(); st.pending.clear();
      clampSel();
      var maxTop = Math.max(0, totalBodyH() - (E.grid.clientHeight - HEAD_H));
      if (E.grid.scrollTop > maxTop) E.grid.scrollTop = maxTop;
      E.progress.hidden = !st.loading;
      updateCount(); scheduleRender();
      if (st.panel && st.panel.type === 'column') requestStats();
      break;
    case 'rows': onRows(m); break;
    case 'cell': if (st.panel && st.panel.type === 'cell' && st.panel.r === m.r && st.panel.c === m.c) fillCellPanel(m.value); else if (pendingCopy && pendingCopy.r === m.r && pendingCopy.c === m.c) { pendingCopy = null; copyText(m.value); } break;
    case 'stats': if (st.panel && st.panel.type === 'column' && m.id === st.statsId) fillStats(m.stats); break;
    case 'typeSet': if (st.cols[m.c]) { st.cols[m.c].type = m.type; delete st.filters[m.c]; renderChips(); headSig = ''; runQuery(); if (st.panel && st.panel.type === 'column' && st.panel.c === m.c) renderColumnPanel(m.c); } break;
    case 'export': download(m.blob, baseName() + (isViewModified() ? '-view' : '') + '.' + (m.fmt === 'jsonl' ? 'jsonl' : m.fmt)); toast('Exported ' + fmtInt(st.count) + ' rows'); break;
    case 'error': onError(m); break;
  }
});

function onReady(m) {
  st.loading = false;
  st.n = m.n; st.count = m.n; st.format = m.format; st.delimiter = m.delimiter; st.jsonPath = m.jsonPath;
  st.skipped = m.skipped; st.skippedLines = m.skippedLines; st.loadMs = performance.now() - st.loadStart;
  syncCols(m.names, m.types, m.widths);
  layoutKey = 'htv:layout:' + hashStr(st.name + '\u0001' + m.names.join('\u0001'));
  loadLayout();
  E.progress.hidden = true; E.progress.classList.remove('indeterminate');
  E.search.disabled = false; E.exportBtn.disabled = !m.n; E.columnsBtn.disabled = !st.cols.length; E.importBtn.disabled = false;
  E.fmeta.textContent = describeSource();
  if (m.skipped) {
    E.warn.hidden = false;
    E.warn.textContent = fmtInt(m.skipped) + ' line' + (m.skipped === 1 ? ' was' : 's were') + ' not valid JSON and ' + (m.skipped === 1 ? 'was' : 'were') + ' skipped (line ' + m.skippedLines.join(', ') + (m.skipped > m.skippedLines.length ? ', …' : '') + ').';
  }
  if (!m.n && !st.cols.length) { E.warn.hidden = false; E.warn.textContent = 'No rows were found in this file.'; }
  layoutChanged();
  runQuery();
  E.grid.focus({ preventScroll: true });
}
function onError(m) {
  if (m.op === 'load' || m.op === 'sample') {
    st.loading = false;
    E.progress.hidden = true;
    E.fmeta.textContent = 'Could not open';
    E.warn.hidden = false; E.warn.textContent = m.message;
    E.importBtn.disabled = false;
  } else toast('Something went wrong: ' + m.message);
}


/* ---------- Query ---------- */
function filterList() {
  var out = [];
  Object.keys(st.filters).forEach(function (k) {
    var f = st.filters[k], c = +k, col = st.cols[c];
    if (!col || !filterActive(f)) return;
    out.push({ c: c, kind: f.kind, op: f.op, value: f.value, min: f.min, max: f.max });
  });
  return out;
}
function filterActive(f) {
  if (!f) return false;
  if (f.kind === 'text') return f.op === 'empty' || f.op === 'notempty' || !!(f.value && f.value.length);
  if (f.kind === 'bool') return !!f.value && f.value !== 'any';
  if (f.kind === 'range') return !!((f.min && String(f.min).trim()) || (f.max && String(f.max).trim()));
  return false;
}
function isViewModified() { return !!(st.search || st.sort.length || filterList().length); }
function runQuery() {
  if (st.loading || !st.loaded) return;
  st.qid++; st.querying = true;
  engine.send({ t: 'query', id: st.qid, search: st.search, filters: filterList(), sort: st.sort.slice() });
  renderChips();
  setTimeout(function (id) { if (st.querying && st.qid === id) { E.progress.hidden = false; E.progress.classList.add('indeterminate'); } }, 150, st.qid);
}
function resetView() {
  st.search = ''; E.search.value = ''; st.sort = []; st.filters = {};
  headSig = ''; runQuery();
  if (st.panel && st.panel.type === 'column') renderColumnPanel(st.panel.c);
}
function updateCount() {
  if (!st.loaded) { E.count.textContent = ''; return; }
  if (st.loading) { E.count.textContent = fmtInt(st.n) + ' rows loaded…'; E.statusRight.textContent = ''; }
  else {
    E.count.textContent = st.count === st.n ? fmtInt(st.n) + ' rows' : fmtInt(st.count) + ' of ' + fmtInt(st.n) + ' rows';
    E.statusRight.textContent = 'Loaded in ' + (st.loadMs / 1000).toFixed(st.loadMs < 10000 ? 2 : 1) + 's · ' + engine.mode() + (st.queryMs ? ' · view in ' + st.queryMs + ' ms' : '');
  }
  E.resetViewBtn.hidden = !isViewModified();
  E.nomatch.hidden = !(st.loaded && !st.loading && st.count === 0 && st.n > 0);
  updateStatusLeft();
}
function updateStatusLeft() {
  if (st.sel.row >= 0 && st.sel.c >= 0 && st.cols[st.sel.c]) {
    var r = getRow(st.sel.row);
    E.statusLeft.textContent = 'Row ' + (r ? fmtInt(r.id + 1) : '…') + ' · ' + st.cols[st.sel.c].name + '  —  Enter to inspect · ⌘/Ctrl+C to copy';
  } else E.statusLeft.textContent = st.loaded && !st.loading ? 'Click a cell to select it · double-click to see the full value · / to search' : '';
}

/* ---------- Search, chips ---------- */
E.search.addEventListener('input', debounce(function () {
  if (st.search === E.search.value) return;
  st.search = E.search.value; runQuery();
}, 180));
E.search.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') { if (E.search.value) { E.search.value = ''; st.search = ''; runQuery(); } else E.grid.focus(); e.stopPropagation(); }
  if (e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); E.grid.focus(); if (st.sel.row < 0 && st.count) selectCell(0, visibleCols()[0]); }
});
E.resetViewBtn.addEventListener('click', resetView);
$('nomatchReset').addEventListener('click', resetView);

function filterLabel(c, f) {
  var name = st.cols[c] ? st.cols[c].name : '?', t = st.cols[c] && st.cols[c].type;
  if (f.kind === 'text') {
    var ops = { contains: 'contains', equals: 'is', not: 'does not contain', starts: 'starts with', empty: 'is empty', notempty: 'is not empty' };
    return [name, ops[f.op] + (f.op === 'empty' || f.op === 'notempty' ? '' : ' “' + f.value + '”')];
  }
  if (f.kind === 'bool') return [name, f.value === 'empty' ? 'is empty' : 'is ' + f.value];
  var lo = f.min && String(f.min).trim(), hi = f.max && String(f.max).trim();
  if (lo && hi) return [name, lo + ' – ' + hi];
  if (lo) return [name, (t === 'date' ? 'from ' : '≥ ') + lo];
  return [name, (t === 'date' ? 'until ' : '≤ ') + hi];
}
function renderChips() {
  E.chips.textContent = '';
  st.sort.forEach(function (s, i) {
    var col = st.cols[s.c]; if (!col) return;
    E.chips.appendChild(h('span', { class: 'chip', title: 'Sorted by ' + col.name, onclick: function () { toggleSort(s.c, false); } }, [
      h('span', null, [st.sort.length > 1 ? (i + 1) + '. ' : '', 'Sort: ', h('b', { text: col.name }), s.dir === 'asc' ? ' ↑' : ' ↓']),
      h('button', { 'aria-label': 'Remove sort', title: 'Remove sort', html: ICON.clear, onclick: function (e) { e.stopPropagation(); st.sort.splice(i, 1); headSig = ''; runQuery(); } })
    ]));
  });
  Object.keys(st.filters).forEach(function (k) {
    var c = +k, f = st.filters[k];
    if (!filterActive(f) || !st.cols[c]) return;
    var lab = filterLabel(c, f);
    E.chips.appendChild(h('span', { class: 'chip', title: 'Edit filter', onclick: function () { openPanel({ type: 'column', c: c }); } }, [
      h('span', null, [h('b', { text: lab[0] }), ' ' + lab[1]]),
      h('button', { 'aria-label': 'Remove filter', title: 'Remove filter', html: ICON.clear, onclick: function (e) { e.stopPropagation(); delete st.filters[k]; headSig = ''; runQuery(); if (st.panel && st.panel.type === 'column' && st.panel.c === c) renderColumnPanel(c); } })
    ]));
  });
  E.resetViewBtn.hidden = !isViewModified();
}

/* ---------- Sorting ---------- */
function toggleSort(c, add) {
  if (st.loading) { toast('Wait for the file to finish loading'); return; }
  var i = st.sort.findIndex(function (s) { return s.c === c; });
  var cur = i >= 0 ? st.sort[i].dir : null, next = cur === null ? 'asc' : cur === 'asc' ? 'desc' : null;
  if (!add) {
    /* A plain click cycles this column when it is the only sort; otherwise it starts a fresh sort. */
    if (st.sort.length > 1) next = 'asc';
    st.sort = next ? [{ c: c, dir: next }] : [];
  }
  else if (i >= 0) { if (next) st.sort[i].dir = next; else st.sort.splice(i, 1); }
  else st.sort.push({ c: c, dir: 'asc' });
  headSig = ''; runQuery();
}
function setSort(c, dir) {
  if (st.loading) return;
  st.sort = dir ? [{ c: c, dir: dir }] : st.sort.filter(function (s) { return s.c !== c; });
  headSig = ''; runQuery();
}


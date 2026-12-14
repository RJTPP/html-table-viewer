/* ---------- Columns & layout ---------- */
function visibleCols() {
  var pinned = [], rest = [];
  for (var i = 0; i < st.order.length; i++) {
    var c = st.order[i], col = st.cols[c];
    if (!col || col.hidden) continue;
    (col.pinned ? pinned : rest).push(c);
  }
  return pinned.concat(rest);
}
function idxWidth() { return Math.max(44, Math.ceil(String(Math.max(st.n, 1)).length * 7.2 + 22)); }
function hashStr(s) { var x = 2166136261; for (var i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return (x >>> 0).toString(36); }
function saveLayout() {
  if (!layoutKey) return;
  var widths = {}, hidden = [], pinned = [];
  st.cols.forEach(function (col) { widths[col.name] = Math.round(col.width); if (col.hidden) hidden.push(col.name); if (col.pinned) pinned.push(col.name); });
  var data = { order: st.order.map(function (c) { return st.cols[c].name; }), widths: widths, hidden: hidden, pinned: pinned, types: st.cols.map(function (c) { return c.userType || null; }) };
  try { localStorage.setItem(layoutKey, JSON.stringify(data)); } catch (e) {}
}
function loadLayout() {
  var raw = null;
  try { raw = localStorage.getItem(layoutKey); } catch (e) {}
  if (!raw) return;
  var d; try { d = JSON.parse(raw); } catch (e) { return; }
  var byName = new Map(st.cols.map(function (c, i) { return [c.name, i]; }));
  if (d.widths) st.cols.forEach(function (col) { var w = d.widths[col.name]; if (w > 0) col.width = Math.max(48, Math.min(1200, w)); });
  if (Array.isArray(d.hidden)) d.hidden.forEach(function (n) { var i = byName.get(n); if (i !== undefined) st.cols[i].hidden = true; });
  if (Array.isArray(d.pinned)) d.pinned.forEach(function (n) { var i = byName.get(n); if (i !== undefined) st.cols[i].pinned = true; });
  if (Array.isArray(d.order)) {
    var seen = new Set(), order = [];
    d.order.forEach(function (n) { var i = byName.get(n); if (i !== undefined && !seen.has(i)) { seen.add(i); order.push(i); } });
    for (var i = 0; i < st.cols.length; i++) if (!seen.has(i)) order.push(i);
    st.order = order;
  }
  if (Array.isArray(d.types)) d.types.forEach(function (t, i) { if (t && st.cols[i] && TYPE_NAME[t] && t !== st.cols[i].type) setType(i, t, true); });
}
function resetLayout() {
  try { localStorage.removeItem(layoutKey); } catch (e) {}
  st.cols.forEach(function (col) { col.width = col.defaultWidth; col.hidden = false; col.pinned = false; });
  st.order = st.cols.map(function (_, i) { return i; });
  layoutChanged();
}
function layoutChanged() {
  saveLayout();
  var hiddenN = st.cols.filter(function (c) { return c.hidden; }).length;
  E.hiddenBadge.hidden = !hiddenN;
  E.hiddenBadge.textContent = hiddenN ? hiddenN + ' hidden' : '';
  clampSel();
  headSig = '';
  scheduleRender();
  if (st.panel && st.panel.type === 'columns') renderColumnsPanel();
}


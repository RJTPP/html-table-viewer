/* ---------- Columns panel ---------- */
var colFilter = '';
function renderColumnsPanel() {
  E.panelTitle.textContent = 'Columns';
  var q = colFilter.toLowerCase();
  var search = h('input', { class: 'input', type: 'search', placeholder: 'Find a column', value: colFilter, style: 'width:100%', 'aria-label': 'Find a column', oninput: function () { colFilter = search.value; renderList(); } });
  var list = h('div', { class: 'collist', role: 'list' });
  var dragFrom = -1;
  function move(from, to) { if (to < 0 || to >= st.order.length || from === to) return; var c = st.order.splice(from, 1)[0]; st.order.splice(to, 0, c); layoutChanged(); }
  function renderList() {
    q = colFilter.toLowerCase();
    list.replaceChildren();
    st.order.forEach(function (c, pos) {
      var col = st.cols[c];
      if (q && col.name.toLowerCase().indexOf(q) < 0) return;
      var vis = h('input', { type: 'checkbox', checked: !col.hidden, 'aria-label': 'Show ' + col.name, onchange: function () {
        if (!vis.checked && visibleCols().length <= 1) { vis.checked = true; toast('At least one column must stay visible'); return; }
        col.hidden = !vis.checked; layoutChanged();
      } });
      var item = h('div', { class: 'colitem', role: 'listitem', draggable: q ? null : 'true', 'data-pos': String(pos) }, [
        q ? null : h('span', { class: 'grip', html: ICON.grip, title: 'Drag to reorder' }),
        vis,
        h('span', { class: 'ty', text: TYPE_GLYPH[col.type] || '', title: TYPE_NAME[col.type] || '' }),
        h('span', { class: 'nm', text: col.name, title: col.name }),
        q ? null : h('button', { class: 'mini mv', title: 'Move up', 'aria-label': 'Move ' + col.name + ' up', html: ICON.up, disabled: pos === 0, onclick: function () { move(pos, pos - 1); } }),
        q ? null : h('button', { class: 'mini mv', title: 'Move down', 'aria-label': 'Move ' + col.name + ' down', html: ICON.down, disabled: pos === st.order.length - 1, onclick: function () { move(pos, pos + 1); } }),
        h('button', { class: 'mini' + (col.pinned ? ' on' : ''), title: col.pinned ? 'Unpin' : 'Pin to left', 'aria-pressed': String(!!col.pinned), 'aria-label': (col.pinned ? 'Unpin ' : 'Pin ') + col.name, html: ICON.pin, onclick: function () { col.pinned = !col.pinned; layoutChanged(); } })
      ]);
      if (!q) {
        item.addEventListener('dragstart', function (e) { dragFrom = pos; item.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', col.name); } catch (err) {} });
        item.addEventListener('dragend', function () { dragFrom = -1; item.classList.remove('dragging'); });
        item.addEventListener('dragover', function (e) {
          if (dragFrom < 0) return; e.preventDefault(); e.stopPropagation();
          var r = item.getBoundingClientRect(), after = e.clientY > r.top + r.height / 2;
          list.querySelectorAll('.drop-before,.drop-after').forEach(function (x) { x.classList.remove('drop-before', 'drop-after'); });
          item.classList.add(after ? 'drop-after' : 'drop-before');
        });
        item.addEventListener('drop', function (e) {
          if (dragFrom < 0) return; e.preventDefault(); e.stopPropagation();
          var r = item.getBoundingClientRect(), after = e.clientY > r.top + r.height / 2, to = pos + (after ? 1 : 0);
          if (to > dragFrom) to--;
          move(dragFrom, to); dragFrom = -1;
        });
      }
      list.appendChild(item);
    });
    if (!list.children.length) list.appendChild(h('p', { class: 'note', text: 'No columns match.' }));
  }
  renderList();
  var hiddenN = st.cols.filter(function (c) { return c.hidden; }).length;
  E.panelBody.replaceChildren(
    search,
    h('div', { style: 'display:flex;gap:6px;margin-top:8px;flex-wrap:wrap' }, [
      h('button', { class: 'btn small', text: 'Show all', disabled: !hiddenN, onclick: function () { st.cols.forEach(function (c) { c.hidden = false; }); layoutChanged(); } }),
      h('button', { class: 'btn small', text: 'Hide all but first', disabled: st.cols.length < 2, onclick: function () { var keep = st.order[0]; st.cols.forEach(function (c, i) { c.hidden = i !== keep; }); layoutChanged(); } }),
      h('span', { class: 'spacer' }),
      h('button', { class: 'btn small ghost', text: 'Reset layout', title: 'Restore original order, widths and visibility', onclick: resetLayout })
    ]),
    list,
    h('p', { class: 'note', style: 'margin-top:12px', text: 'Drag or use the arrows to reorder. Pinned columns stay on the left while you scroll. Your layout is remembered for this file in this browser.' })
  );
  if (document.activeElement === document.body) search.focus({ preventScroll: true });
}
E.columnsBtn.addEventListener('click', function () { if (st.panel && st.panel.type === 'columns') closePanel(); else { colFilter = ''; openPanel({ type: 'columns' }); } });


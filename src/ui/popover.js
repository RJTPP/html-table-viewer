/* ---------- Popover & column menu ---------- */
var popAnchor = null;
function openPopover(anchor, build, align) {
  closePopover();
  popAnchor = anchor;
  E.popover.replaceChildren();
  build(E.popover);
  E.popover.hidden = false;
  var r = anchor.getBoundingClientRect(), pw = E.popover.offsetWidth, ph = E.popover.offsetHeight;
  var left = align === 'left' ? r.left : r.right - pw;
  left = Math.max(8, Math.min(left, window.innerWidth - pw - 8));
  var top = r.bottom + 4;
  if (top + ph > window.innerHeight - 8) top = Math.max(8, r.top - ph - 4);
  E.popover.style.left = left + 'px'; E.popover.style.top = top + 'px';
  var first = E.popover.querySelector('button:not(:disabled), input, select');
  if (first) first.focus({ preventScroll: true });
}
function closePopover() {
  if (E.popover.hidden) return;
  E.popover.hidden = true; E.popover.replaceChildren();
  if (menuCol >= 0) { menuCol = -1; headSig = ''; scheduleRender(); }
  popAnchor = null;
}
function mi(icon, label, fn, opts) {
  opts = opts || {};
  return h('button', { class: 'mi', role: 'menuitem', disabled: opts.disabled, onclick: function () { closePopover(); fn(); } }, [
    h('span', { html: icon || '', style: 'display:inline-flex;width:15px' }), label, opts.k ? h('span', { class: 'k', text: opts.k }) : null
  ]);
}
document.addEventListener('pointerdown', function (e) {
  if (E.popover.hidden) return;
  if (E.popover.contains(e.target) || (popAnchor && popAnchor.contains(e.target))) return;
  /* The header is re-rendered while its menu is open, so the menu button may be a new element. */
  var hm = e.target.closest && e.target.closest('.hm');
  if (hm && menuCol >= 0 && +hm.closest('.hc').dataset.c === menuCol) return;
  closePopover();
});
E.popover.addEventListener('keydown', function (e) {
  var items = Array.prototype.slice.call(E.popover.querySelectorAll('.mi:not(:disabled)'));
  var i = items.indexOf(document.activeElement);
  if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); items[(i + 1) % items.length].focus(); }
  else if (e.key === 'ArrowUp' && items.length) { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
});
function openColumnMenu(c, anchor) {
  var col = st.cols[c];
  menuCol = c; headSig = '';
  openPopover(anchor, function (p) {
    p.setAttribute('role', 'menu');
    p.appendChild(h('div', { class: 'ph', text: col.name + ' · ' + (TYPE_NAME[col.type] || '') }));
    var sorted = st.sort.find(function (s) { return s.c === c; });
    p.appendChild(mi(ICON.up, 'Sort ascending', function () { setSort(c, 'asc'); }, { disabled: st.loading }));
    p.appendChild(mi(ICON.down, 'Sort descending', function () { setSort(c, 'desc'); }, { disabled: st.loading }));
    if (sorted) p.appendChild(mi(ICON.clear, 'Remove sort', function () { setSort(c, null); }));
    p.appendChild(h('hr'));
    p.appendChild(mi(ICON.filter, 'Filter & summary…', function () { openPanel({ type: 'column', c: c }); }, { disabled: st.loading }));
    p.appendChild(mi(ICON.pin, col.pinned ? 'Unpin column' : 'Pin to left', function () { col.pinned = !col.pinned; layoutChanged(); }));
    p.appendChild(mi(ICON.fit, 'Fit width to content', function () { autoFit(c); }));
    p.appendChild(mi(ICON.hide, 'Hide column', function () { col.hidden = true; layoutChanged(); }, { disabled: visibleCols().length <= 1 }));
  }, 'right');
  scheduleRender();
}


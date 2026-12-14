/* ---------- Global keys ---------- */
document.addEventListener('keydown', function (e) {
  var a = document.activeElement, typing = a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT');
  if ((e.metaKey || e.ctrlKey) && (e.key === 'o' || e.key === 'O')) { e.preventDefault(); pickFile(); return; }
  if (e.key === 'Escape') {
    if (!E.popover.hidden) {
      var anc = popAnchor, mc = menuCol;
      closePopover();
      if (mc >= 0) {
        /* Re-render now so the header button we focus is the one that stays on screen. */
        if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        render();
        var hb = E.ghead.querySelector('.hc[data-c="' + mc + '"] .hm'); if (hb) anc = hb;
      }
      if (anc && anc.isConnected) anc.focus({ preventScroll: true }); else E.grid.focus({ preventScroll: true });
      e.preventDefault(); return;
    }
    if (st.panel && !E.pasteDlg.open) { closePanel(); E.grid.focus({ preventScroll: true }); e.preventDefault(); return; }
    return;
  }
  if (typing) return;
  if (e.key === '/' && st.loaded && !st.loading) { e.preventDefault(); E.search.focus(); E.search.select(); }
});

updateCount();

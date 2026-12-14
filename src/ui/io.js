/* ---------- Export & import options ---------- */
E.exportBtn.addEventListener('click', function () {
  openPopover(E.exportBtn, function (p) {
    var vis = visibleCols();
    p.appendChild(h('div', { class: 'ph', text: 'Export ' + fmtInt(st.count) + ' rows × ' + vis.length + ' columns' + (isViewModified() ? ' (current view)' : '') }));
    function go(fmt) { engine.send({ t: 'export', fmt: fmt, cols: visibleCols() }); toast('Preparing export…'); }
    p.appendChild(mi('', 'CSV', function () { go('csv'); }, { k: '.csv' }));
    p.appendChild(mi('', 'TSV', function () { go('tsv'); }, { k: '.tsv' }));
    p.appendChild(mi('', 'JSON Lines', function () { go('jsonl'); }, { k: '.jsonl' }));
    p.appendChild(mi('', 'JSON array', function () { go('json'); }, { k: '.json' }));
  }, 'right');
});
E.importBtn.addEventListener('click', function () {
  openPopover(E.importBtn, function (p) {
    var fmt = h('select', { class: 'input' }, [['auto', 'Detect automatically'], ['csv', 'CSV / TSV'], ['jsonl', 'JSONL'], ['json', 'JSON']].map(function (o) { return h('option', { value: o[0], selected: st.opts.format === o[0], text: o[1] }); }));
    var del = h('select', { class: 'input' }, [['auto', 'Detect automatically'], [',', 'Comma ( , )'], ['\t', 'Tab'], [';', 'Semicolon ( ; )'], ['|', 'Pipe ( | )']].map(function (o) { return h('option', { value: o[0], selected: st.opts.delimiter === o[0], text: o[1] }); }));
    var hdr = h('input', { type: 'checkbox', checked: st.opts.header });
    function sync() { var csv = fmt.value === 'csv' || (fmt.value === 'auto' && st.format === 'csv'); del.disabled = !csv; hdr.disabled = !csv; }
    fmt.addEventListener('change', sync); sync();
    p.appendChild(h('div', { class: 'form' }, [
      h('div', { class: 'field' }, [h('label', { text: 'Format' }), fmt]),
      h('div', { class: 'field' }, [h('label', { text: 'Delimiter' }), del]),
      h('label', { class: 'chk' }, [hdr, 'First row has column names']),
      h('button', { class: 'btn primary', text: 'Reload', disabled: !st.source, onclick: function () { var src = st.source, name = st.sourceName; closePopover(); loadSource(src, name, { format: fmt.value, delimiter: del.value, header: hdr.checked }); } })
    ]));
  }, 'left');
});

/* ---------- Opening files ---------- */
function openFile(file) { if (file) loadSource(file, file.name, {}); }
function pickFile() { E.fileInput.value = ''; E.fileInput.click(); }
E.fileInput.addEventListener('change', function () { openFile(E.fileInput.files && E.fileInput.files[0]); });
E.openBtn.addEventListener('click', pickFile);
$('emptyOpen').addEventListener('click', pickFile);
function openPaste() { closePopover(); E.pasteDlg.returnValue = ''; E.pasteDlg.showModal(); E.pasteText.focus(); }
E.pasteBtn.addEventListener('click', openPaste);
$('emptyPaste').addEventListener('click', openPaste);
$('emptySample').addEventListener('click', function () {
  st.source = null; st.sourceName = 'sample-customers.csv'; st.opts = { format: 'csv', delimiter: ',', header: true };
  startLoading(); engine.send({ t: 'sample', count: 25000 });
});
E.pasteDlg.addEventListener('close', function () {
  if (E.pasteDlg.returnValue !== 'load') return;
  var text = E.pasteText.value;
  if (!text.trim()) return;
  loadSource(text, 'Pasted data', { format: E.pasteFormat.value });
});
E.pasteText.addEventListener('keydown', function (e) {
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); E.pasteDlg.close('load'); }
});

var dragDepth = 0;
function hasFiles(e) { var t = e.dataTransfer && e.dataTransfer.types; return t && Array.prototype.indexOf.call(t, 'Files') >= 0; }
window.addEventListener('dragenter', function (e) { if (!hasFiles(e)) return; e.preventDefault(); dragDepth++; E.dropzone.hidden = false; });
window.addEventListener('dragover', function (e) { if (!hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
window.addEventListener('dragleave', function (e) { if (!hasFiles(e)) return; dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) E.dropzone.hidden = true; });
window.addEventListener('drop', function (e) {
  if (!hasFiles(e)) return;
  e.preventDefault(); dragDepth = 0; E.dropzone.hidden = true;
  openFile(e.dataTransfer.files && e.dataTransfer.files[0]);
});
document.addEventListener('paste', function (e) {
  if (st.loaded || E.pasteDlg.open) return;
  var a = document.activeElement; if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA')) return;
  var text = e.clipboardData && e.clipboardData.getData('text/plain');
  if (text && text.trim()) { e.preventDefault(); loadSource(text, 'Pasted data', {}); }
});


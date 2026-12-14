/* ---------- Side panel ---------- */
function openPanel(p) {
  closePopover();
  st.panel = p;
  E.panel.hidden = false;
  if (p.type === 'cell') showCell();
  else if (p.type === 'column') renderColumnPanel(p.c);
  else if (p.type === 'columns') renderColumnsPanel();
  headSig = ''; scheduleRender();
}
function closePanel() {
  if (!st.panel) return;
  st.panel = null; E.panel.hidden = true; E.panelBody.replaceChildren();
  headSig = ''; scheduleRender();
}
E.panelClose.addEventListener('click', function () { closePanel(); E.grid.focus({ preventScroll: true }); });

function showCell() {
  var r = getRow(st.sel.row), c = st.sel.c, col = st.cols[c];
  if (!r || !col) { E.panelTitle.textContent = 'Cell'; E.panelBody.replaceChildren(h('p', { class: 'note', text: 'Select a cell to see its full value.' })); return; }
  st.panel = { type: 'cell', r: r.id, c: c };
  E.panelTitle.textContent = col.name;
  E.panelBody.replaceChildren(h('p', { class: 'note', text: 'Loading…' }));
  engine.send({ t: 'cell', r: r.id, c: c });
}
function fillCellPanel(value) {
  var p = st.panel, col = st.cols[p.c], pretty = value, isJson = false;
  var tv = value.trim();
  if ((tv[0] === '{' && tv[tv.length - 1] === '}') || (tv[0] === '[' && tv[tv.length - 1] === ']')) {
    try { pretty = JSON.stringify(JSON.parse(tv), null, 2); isJson = true; } catch (e) {}
  }
  var meta = [h('dt', { text: 'Row' }), h('dd', { text: fmtInt(p.r + 1) }), h('dt', { text: 'Column' }), h('dd', { text: col.name, title: col.name }),
              h('dt', { text: 'Type' }), h('dd', { text: (TYPE_NAME[col.type] || '') + (isJson ? ' · JSON' : '') }), h('dt', { text: 'Length' }), h('dd', { text: fmtInt(value.length) + ' characters' })];
  E.panelBody.replaceChildren(
    h('div', { class: 'sec' }, [h('h3', null, ['Value', h('span', { class: 'spacer' }), h('button', { class: 'btn small', html: ICON.copy + ' Copy', onclick: function () { copyText(value); } })]),
      value === '' ? h('p', { class: 'note', text: 'This cell is empty.' }) : h('pre', { class: 'cellval', text: pretty })]),
    h('div', { class: 'sec' }, [h('h3', { text: 'Details' }), h('dl', { class: 'kv' }, meta)]),
    h('p', { class: 'note', text: 'Use the arrow keys to move between cells while this panel is open.' })
  );
}

function renderColumnPanel(c) {
  var col = st.cols[c]; if (!col) { closePanel(); return; }
  st.panel = { type: 'column', c: c };
  E.panelTitle.textContent = col.name;
  var typeSel = h('select', { class: 'input', 'aria-label': 'Column type', onchange: function () { setType(c, typeSel.value); } },
    ['text', 'number', 'date', 'boolean'].map(function (t) { return h('option', { value: t, selected: col.type === t, text: TYPE_NAME[t] }); }));
  var typeSec = h('div', { class: 'sec' }, [h('h3', { text: 'Type' }), typeSel,
    h('p', { class: 'note', style: 'margin:6px 0 0', text: col.userType ? 'Set by you.' : 'Detected from the data. Change it if values should sort as numbers, dates or text.' })]);
  E.panelBody.replaceChildren(typeSec, filterSection(c), h('div', { class: 'sec', id: 'statsSec' }, [h('h3', { text: 'Summary' }), h('p', { class: 'note', text: 'Calculating…' })]));
  requestStats();
}
function setType(c, t, silent) {
  var col = st.cols[c]; if (!col) return;
  col.userType = t;
  engine.send({ t: 'setType', c: c, type: t });
  if (!silent) saveLayout();
}
var applyFilterSoon = debounce(function () { headSig = ''; runQuery(); }, 250);
function filterSection(c) {
  var col = st.cols[c], t = col.type;
  var kind = t === 'boolean' ? 'bool' : (t === 'number' || t === 'date') ? 'range' : 'text';
  var f = st.filters[c];
  if (!f || f.kind !== kind) f = st.filters[c] = kind === 'text' ? { kind: 'text', op: 'contains', value: '' } : kind === 'bool' ? { kind: 'bool', value: 'any' } : { kind: 'range', min: '', max: '' };
  var body;
  if (kind === 'text') {
    var input = h('input', { class: 'input', type: 'text', value: f.value, placeholder: 'Value', 'aria-label': 'Filter value', oninput: function () { f.value = input.value; applyFilterSoon(); } });
    var op = h('select', { class: 'input', 'aria-label': 'Filter condition', onchange: function () { f.op = op.value; input.hidden = f.op === 'empty' || f.op === 'notempty'; applyFilterSoon(); } },
      [['contains', 'contains'], ['equals', 'is exactly'], ['starts', 'starts with'], ['not', 'does not contain'], ['empty', 'is empty'], ['notempty', 'is not empty']].map(function (o) { return h('option', { value: o[0], selected: f.op === o[0], text: o[1] }); }));
    input.hidden = f.op === 'empty' || f.op === 'notempty';
    body = h('div', null, [h('div', { class: 'field' }, [op]), h('div', { class: 'field' }, [input]), h('p', { class: 'note', style: 'margin:0', text: 'Not case-sensitive.' })]);
  } else if (kind === 'bool') {
    var seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Show rows where value is' });
    [['any', 'Any'], ['true', 'True'], ['false', 'False'], ['empty', 'Empty']].forEach(function (o) {
      seg.appendChild(h('button', { type: 'button', 'aria-pressed': String(f.value === o[0]), text: o[1], onclick: function () {
        f.value = o[0]; seg.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.textContent === o[1])); }); applyFilterSoon();
      } }));
    });
    body = seg;
  } else {
    var it = t === 'date' ? 'date' : 'number';
    var mn = h('input', { class: 'input', type: it, step: it === 'number' ? 'any' : null, value: f.min || '', 'aria-label': t === 'date' ? 'From' : 'Minimum', oninput: function () { f.min = mn.value; applyFilterSoon(); } });
    var mx = h('input', { class: 'input', type: it, step: it === 'number' ? 'any' : null, value: f.max || '', 'aria-label': t === 'date' ? 'To' : 'Maximum', oninput: function () { f.max = mx.value; applyFilterSoon(); } });
    body = h('div', { class: 'two' }, [h('div', { class: 'field' }, [h('label', { text: t === 'date' ? 'From' : 'Min' }), mn]), h('div', { class: 'field' }, [h('label', { text: t === 'date' ? 'To' : 'Max' }), mx])]);
  }
  var clear = h('button', { class: 'btn small ghost', text: 'Clear', onclick: function () { delete st.filters[c]; headSig = ''; runQuery(); renderColumnPanel(c); } });
  return h('div', { class: 'sec' }, [h('h3', null, ['Filter', h('span', { class: 'spacer' }), clear]), body]);
}
function requestStats() {
  if (!st.panel || st.panel.type !== 'column') return;
  st.statsId++;
  engine.send({ t: 'stats', id: st.statsId, c: st.panel.c });
}
function fillStats(s) {
  var sec = document.getElementById('statsSec'); if (!sec) return;
  var c = st.panel.c, col = st.cols[c], t = col.type, kids = [h('h3', { text: 'Summary' + (isViewModified() ? ' · current view' : '') })];
  var pct = function (n) { return s.count ? ' (' + (n / s.count * 100).toFixed(n && n < s.count && n / s.count < 0.001 ? 2 : 1) + '%)' : ''; };
  var kv = [['Rows', fmtInt(s.count)], ['Filled', fmtInt(s.filled) + pct(s.filled)], ['Empty', fmtInt(s.empty) + pct(s.empty)], ['Unique', (s.capped ? 'more than ' : '') + fmtInt(s.unique)]];
  var fv = function (x) { return t === 'date' ? fmtDate(x, true) : fmtNum(x); };
  if (s.min !== undefined) {
    kv.push(['Min', fv(s.min)], ['Max', fv(s.max)]);
    if (t === 'number') kv.push(['Mean', fmtNum(s.mean)]);
    kv.push(['Median', fv(s.median)]);
  } else if (t === 'text' && s.filled) kv.push(['Length', fmtInt(s.minLen) + ' – ' + fmtInt(s.maxLen) + ' chars']);
  if (s.invalid) kv.push(['Not ' + (t === 'date' ? 'dates' : 'numbers'), fmtInt(s.invalid)]);
  var dl = h('dl', { class: 'kv' }); kv.forEach(function (p) { dl.appendChild(h('dt', { text: p[0] })); dl.appendChild(h('dd', { text: p[1], title: p[1] })); });
  kids.push(dl);
  if (s.hist && s.max > s.min) {
    var mx = Math.max.apply(null, s.hist), hist = h('div', { class: 'hist', role: 'img', 'aria-label': 'Distribution of values' }), step = (s.max - s.min) / s.hist.length;
    s.hist.forEach(function (n, i) { hist.appendChild(h('div', { style: 'height:' + (n ? Math.max(3, n / mx * 100) : 0) + '%', title: fv(s.min + i * step) + ' – ' + fv(s.min + (i + 1) * step) + ': ' + fmtInt(n) })); });
    kids.push(hist, h('div', { class: 'hist-axis' }, [h('span', { text: fv(s.min) }), h('span', { text: fv(s.max) })]));
  }
  if (s.top.length && (t === 'text' || t === 'boolean' || s.unique <= 50 || s.top[0][1] > 1)) {
    var tops = h('div', { class: 'tops' }), maxN = s.top[0][1];
    s.top.forEach(function (p) {
      tops.appendChild(h('button', { class: 'top', title: (t === 'text' ? 'Filter to rows where ' + col.name + ' is “' + p[0] + '”' : p[0]), onclick: function () {
        if (t === 'text' && p[0].slice(-1) !== '…') { st.filters[c] = { kind: 'text', op: 'equals', value: p[0] }; headSig = ''; runQuery(); renderColumnPanel(c); }
        else if (t === 'boolean') { st.filters[c] = { kind: 'bool', value: p[0].toLowerCase() }; headSig = ''; runQuery(); renderColumnPanel(c); }
      } }, [h('span', { class: 'bar', style: 'width:' + (p[1] / maxN * 100) + '%' }), h('span', { class: 'v', text: p[0] }), h('span', { class: 'c', text: fmtInt(p[1]) })]));
    });
    kids.push(h('h3', { text: 'Most common', style: 'margin-top:16px' }), tops);
  }
  sec.replaceChildren.apply(sec, kids);
}


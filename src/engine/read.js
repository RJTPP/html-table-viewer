/* ---------- Reading ---------- */
async function feed(src, onText, my) {
  if (typeof src === 'string') { onText(src, true, src.length, src.length); return true; }
  var total = src.size, bytes = 0, reader = src.stream().getReader(), dec = new TextDecoder('utf-8');
  var lastYield = Date.now();
  for (;;) {
    var res = await reader.read();
    if (my !== LID) { try { reader.cancel(); } catch (e) {} return false; }
    if (res.done) break;
    bytes += res.value.byteLength;
    onText(dec.decode(res.value, { stream: true }), false, bytes, total);
    if (Date.now() - lastYield > 40) {
      await new Promise(function (r) { setTimeout(r, 0); });
      lastYield = Date.now();
      if (my !== LID) { try { reader.cancel(); } catch (e) {} return false; }
    }
  }
  onText(dec.decode(), true, bytes, total);
  return true;
}

async function sniff(src, name, opts) {
  if (opts.format && opts.format !== 'auto') return opts.format;
  var m = /\.([a-z0-9]+)$/i.exec(name || '');
  var ext = m ? m[1].toLowerCase() : '';
  if (ext === 'csv' || ext === 'tsv' || ext === 'tab') return 'csv';
  if (ext === 'jsonl' || ext === 'ndjson') return 'jsonl';
  var head = typeof src === 'string' ? src.slice(0, 65536) : await src.slice(0, 65536).text();
  head = head.replace(/^﻿/, '').replace(/^\s+/, '');
  if (head[0] === '[') return 'json';
  if (head[0] === '{') {
    var nl = head.indexOf('\n');
    if (nl < 0 || !/\S/.test(head.slice(nl))) return 'json';
    try { JSON.parse(head.slice(0, nl)); return 'jsonl'; } catch (e) { return 'json'; }
  }
  return 'csv';
}


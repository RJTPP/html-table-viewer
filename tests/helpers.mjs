/* Test helpers: run the background engine in Node, the same way the page's main-thread fallback does. */
import { engineSource } from '../build.mjs';

const EXPOSE = ['parseCSV', 'detectDelimiter', 'detectType', 'isNum', 'parseDate', 'sniff', 'handle'];

/** Creates a fresh engine from the given source (src/engine by default). */
export function createEngine(source = engineSource()) {
  const out = [];
  const self = { postMessage: (m) => out.push(m), onmessage: null };
  const api = new Function('self', `${source}\nreturn { ${EXPOSE.join(', ')}, get S() { return S; } };`)(self);
  /** Sends a message and returns everything the engine posted back. */
  async function send(message) { await api.handle(message); return out.splice(0); }
  /** Loads data and returns the 'ready' message. */
  async function load(src, name = 'data', opts = {}) {
    const msgs = await send({ t: 'load', src, name, opts: { format: 'auto', delimiter: 'auto', header: true, ...opts } });
    const ready = msgs.find((m) => m.t === 'ready');
    if (!ready) throw new Error('engine did not report ready');
    return ready;
  }
  /** Runs a query and returns the first column(s) of the resulting rows. */
  async function view(query, cols = [0]) {
    const id = (view.id = (view.id || 0) + 1);
    const [v] = await send({ t: 'query', id, ...query });
    const [rows] = await send({ t: 'rows', ver: id, block: 0, start: 0, count: 1e6 });
    return { count: v.count, rows: rows.cells.map((r) => (cols.length === 1 ? r[cols[0]] : cols.map((c) => r[c]))) };
  }
  return { api, send, load, view, get state() { return api.S; } };
}

/** A File-like object whose stream() yields the text in chunks of the given byte size. */
export function chunkedFile(text, chunkSize, name = 'file.csv') {
  const buf = Buffer.from(text, 'utf8');
  return {
    name,
    size: buf.length,
    stream() {
      let i = 0;
      return new ReadableStream({
        pull(controller) {
          if (i >= buf.length) { controller.close(); return; }
          controller.enqueue(new Uint8Array(buf.subarray(i, i + chunkSize)));
          i += chunkSize;
        }
      });
    },
    slice(a, b) { const part = buf.subarray(a, b); return { text: async () => part.toString('utf8') }; },
    text: async () => text
  };
}

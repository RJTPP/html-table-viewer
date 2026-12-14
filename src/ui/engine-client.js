/* ---------- Engine (worker with main-thread fallback) ---------- */
var engine = (function () {
  var src = $('worker-src').textContent, handler = null, worker = null, ready = false, queue = [], fallback = false, fake = null;
  function onMsg(m) { if (m && m.t === 'pong') { if (!ready) { ready = true; flush(); } return; } if (handler) handler(m); }
  function flush() { var q = queue; queue = []; for (var i = 0; i < q.length; i++) post(q[i]); }
  function startFallback() {
    if (fallback) return;
    fallback = true;
    if (worker) { try { worker.terminate(); } catch (e) {} worker = null; }
    fake = { onmessage: null, postMessage: function (m) { setTimeout(function () { onMsg(m); }, 0); } };
    try { new Function('self', src)(fake); } catch (e) { console.error(e); }
    ready = true; flush();
  }
  function post(m) {
    if (!ready) { queue.push(m); return; }
    if (fallback) setTimeout(function () { fake.onmessage({ data: m }); }, 0);
    else worker.postMessage(m);
  }
  try {
    var url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
    worker = new Worker(url);
    worker.onmessage = function (e) { onMsg(e.data); };
    worker.onerror = function (e) { if (!ready) { if (e.preventDefault) e.preventDefault(); startFallback(); } else console.error(e); };
    worker.postMessage({ t: 'ping' });
    setTimeout(function () { if (!ready) startFallback(); }, 2500);
  } catch (e) { startFallback(); }
  return { send: post, on: function (fn) { handler = fn; }, mode: function () { return fallback ? 'main thread' : 'background worker'; } };
})();


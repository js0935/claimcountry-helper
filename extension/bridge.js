// W9 / Y15 / Z15：隔離世界橋接 — 讀 localStorage → 徽章＋chrome.storage 給 popup
(function () {
  const g = k => { try { return JSON.parse(localStorage.getItem('c c h:' + k)); } catch (e) { return null; } };
  let last = '';
  function send() {
    try {
      const hourly = g('hourly');
      const stats = g('stats');
      const wasRunning = localStorage.getItem('c c h:wasRunning');
      const running = wasRunning === 'true';
      const n = hourly && typeof hourly.n === 'number' ? hourly.n : 0;
      const text = (running ? '▶' : '') + (n > 0 ? String(n) : '');
      if (text !== last) {
        last = text;
        chrome.runtime.sendMessage({ type: 'cc-badge', text, running, hourly: n, accepted: (stats && stats.accepted) || 0 });
      }
      // Z15：給 popup 的狀態（多帶 myName、hold、wasRunning）
      try {
        chrome.storage.local.set({
          ccStatus: {
            hourly: n,
            accepted: (stats && stats.accepted) || 0,
            sent: (stats && stats.sent) || 0,
            running,
            myName: g('myName') || '',
            hold: g('hold'),
            ts: Date.now()
          }
        });
      } catch (e) {}
    } catch (e) {}
  }
  setInterval(send, 2000);
  send();
})();


// AI 顧問：MAIN world 的助手受頁面 CSP 限制（fetch 連不出去）→ postMessage 到這裡 → background 代送
(function () {
  try {
    document.documentElement.setAttribute('data-cc-bridge', '1');
    window.addEventListener('message', function (ev) {
      if (ev.source !== window) return;
      const d = ev.data;
      if (!d || d.__ccAiHttpReq !== true) return;
      try {
        chrome.runtime.sendMessage({ type: 'cc-ai-http', url: d.url, headers: d.headers, body: d.body, timeout: d.timeout }, function (res) {
          try {
            window.postMessage(Object.assign({ __ccAiHttpRes: true, id: d.id }, res && res.ok ? { status: res.status, text: res.text, retryAfter: res.retryAfter } : { error: (res && res.error) || 'bridge failed' }), '*');
          } catch (e) {}
        });
      } catch (e) {
        try { window.postMessage({ __ccAiHttpRes: true, id: d.id, error: String((e && e.message) || e) }, '*'); } catch (e2) {}
      }
    });
  } catch (e) {}
})();

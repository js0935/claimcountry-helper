// W9 / Y15：隔離世界橋接 — 讀 localStorage（同源共用）→ 送 background 更新徽章＋寫 chrome.storage 給 popup 顯示狀態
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
      // Y15：給 popup 的即時狀態（含時間戳）
      try {
        chrome.storage.local.set({
          ccStatus: {
            hourly: n,
            accepted: (stats && stats.accepted) || 0,
            sent: (stats && stats.sent) || 0,
            running,
            ts: Date.now()
          }
        });
      } catch (e) {}
    } catch (e) {}
  }
  setInterval(send, 2000);
  send();
})();

// W9：隔離世界橋接 — 讀 localStorage（同源共用）把狀態送給 background 更新圖示徽章
// 注意：content.js 跑在 world: MAIN（沒有 chrome API），所以由這個 bridge 負責。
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
    } catch (e) {}
  }
  setInterval(send, 2000);
  send();
})();

// 點擊擴充功能圖示 → 開啟遊戲網站
chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: 'https://claimcountry.world/' });
});

// Q2：右鍵選單（不破壞「點圖示開站」）
const MENU = [
  { id: 'open-site', title: '🌍 開啟 Claim Your Country', url: 'https://claimcountry.world/' },
  { id: 'open-github', title: '📦 開啟 GitHub 專案', url: 'https://github.com/js0935/claimcountry-helper' },
];

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    for (const m of MENU) chrome.contextMenus.create({ id: m.id, title: m.title, contexts: ['action'] });
  });
});

chrome.contextMenus.onClicked.addListener((info) => {
  const hit = MENU.find(m => m.id === info.menuItemId);
  if (hit) chrome.tabs.create({ url: hit.url });
});

// W9：圖示徽章（由 bridge.js 送來）
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.type !== 'cc-badge') return;
  const text = String(msg.text || '').slice(0, 4);
  chrome.action.setBadgeText({ text });
  chrome.action.setBadgeBackgroundColor({ color: msg.running ? '#2d6cdf' : '#3a6' });
  sendResponse && sendResponse({ ok: true });
});


// AI 顧問代送：頁面 MAIN world 受 CSP 限制連不出去 → 由 service worker 代送（manifest host_permissions）
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.type !== 'cc-ai-http') return;
  (async () => {
    try {
      const url = String(msg.url || '');
      if (!/^https?:\/\//i.test(url)) throw new Error('bad url');
      const ctl = new AbortController();
      const ms = Math.min(60000, Math.max(5000, Number(msg.timeout) || 30000));
      const timer = setTimeout(() => { try { ctl.abort(); } catch (e) {} }, ms);
      try {
        const r = await fetch(url, { method: String(msg.method || 'POST'), headers: msg.headers || {}, body: msg.body || undefined, signal: ctl.signal });
        const text = await r.text();
        const ra = r.headers.get('retry-after');
        sendResponse({ ok: true, status: r.status, text, retryAfter: ra || undefined });
      } finally { clearTimeout(timer); }
    } catch (e) {
      sendResponse({ ok: false, error: e && e.message ? e.message : String(e) });
    }
  })();
  return true;   // async sendResponse
});

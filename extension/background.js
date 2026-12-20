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

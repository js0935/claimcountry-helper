// Q21 popup：點圖示時立刻開站並自我關閉（保留「點圖示開站」行為）
const SITE = 'https://claimcountry.world/';
document.getElementById('ver').textContent = 'v' + chrome.runtime.getManifest().version;
document.getElementById('open').onclick = () => {
  chrome.tabs.create({ url: SITE });
  window.close();
};
document.getElementById('opt').onclick = ev => { ev.preventDefault(); chrome.runtime.openOptionsPage(); };
document.getElementById('gh').onclick = ev => {
  ev.preventDefault();
  chrome.tabs.create({ url: 'https://github.com/js0935/claimcountry-helper' });
};
chrome.tabs.create({ url: SITE }, () => window.close());

// Q21 / Y15 popup：
//  - 遊戲分頁有在跑（ccStatus 15 秒內）→ 顯示即時狀態（小時計數、已送／計入、執行中）
//  - 沒有狀態 → 直接開站並自我關閉（保留「點圖示開站」行為）
const SITE = 'https://claimcountry.world/';
document.getElementById('ver').textContent = 'v' + chrome.runtime.getManifest().version;
document.getElementById('open').onclick = () => { chrome.tabs.create({ url: SITE }); window.close(); };
document.getElementById('opt').onclick = ev => { ev.preventDefault(); chrome.runtime.openOptionsPage(); };
document.getElementById('gh').onclick = ev => { ev.preventDefault(); chrome.tabs.create({ url: 'https://github.com/js0935/claimcountry-helper' }); };

chrome.storage.local.get(['ccStatus'], o => {
  const st = o && o.ccStatus;
  const fresh = st && typeof st.ts === 'number' && Date.now() - st.ts < 15000;
  if (!fresh) {
    // 沒有遊戲分頁 → 直接開站
    chrome.tabs.create({ url: SITE }, () => window.close());
    return;
  }
  const el = document.getElementById('status');
  el.style.display = 'block';
  el.innerHTML = '<div>狀態：<b>' + (st.running ? '執行中' : '已停止') + '</b>' + (st.myName ? ' · ' + st.myName : '') + '</div>' +
    '<div>小時計數：<b>' + st.hourly + '</b> / 150</div>' +
    '<div>已送 ' + st.sent + ' · 計入 ' + st.accepted + '</div>' +
    (typeof st.hold === 'number' ? '<div>控制度：<b>' + st.hold + '%</b></div>' : '') +
    '<div class="hint">更新於 ' + Math.round((Date.now() - st.ts) / 1000) + ' 秒前</div>';
  document.getElementById('note').textContent = '遊戲分頁已開啟：點按鈕可切到遊戲網站。';
});

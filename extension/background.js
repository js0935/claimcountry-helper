// 點擊擴充功能圖示 → 開啟遊戲網站
chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: 'https://claimcountry.world/' });
});

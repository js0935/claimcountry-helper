// 冒煙測試：在已載入助手的頁面 DevTools console 貼上執行（或由自動化注入）
// 回傳 R 陣列，最後一行是 PASS/FAIL 匯總
(async function () {
  const R = [];
  const ok = (name, cond) => R.push((cond ? 'PASS ' : 'FAIL ') + name);
  const has = id => !!document.getElementById(id);

  // 面板骨架
  ok('面板存在', has('cc-helper-ui'));
  ok('標題列（拖曳）', has('cc-h-head'));
  ok('標題含版本 v7', /v7(\.\d+)?$/.test((document.querySelector('#cc-h-head b')?.textContent || '').trim()));
  ok('配額列存在', has('cc-h-quota'));
  ok('統計列存在', has('cc-h-stat'));
  ok('日誌列存在', has('cc-h-log'));
  ok('速度滑桿', has('cc-h-cps'));
  ok('迷你圖示存在', has('cc-h-mini'));

  // 14 個開關（含 P18 外星人 2 個）
  const toggles = ['cc-h-join', 'cc-h-switch', 'cc-h-next', 'cc-h-rest', 'cc-h-vote', 'cc-h-notify',
    'cc-h-rotate', 'cc-h-attack', 'cc-h-ally', 'cc-h-chat', 'cc-h-allyapply', 'cc-h-allyassist',
    'cc-h-alien', 'cc-h-alienpause'];
  ok('14 個開關', toggles.every(has));
  ok('外星人開關（P18）', has('cc-h-alien') && has('cc-h-alienpause'));

  // 按鈕列
  ok('匯出/匯入按鈕', has('cc-h-exp') && has('cc-h-imp'));
  ok('CSV 按鈕（M10）', has('cc-h-csv'));
  ok('自訂鍵按鈕（M11）', has('cc-h-keys'));
  ok('重置按鈕（P1）', has('cc-h-reset'));
  ok('日誌按鈕（P8）', has('cc-h-logall'));
  ok('診斷按鈕（P14）', has('cc-h-diag'));
  ok('自測按鈕（P13）', has('cc-h-selftest'));
  ok('備份按鈕（P9）', has('cc-h-backup'));

  // 進度條 / 歷史圖
  ok('進度條（M4）', has('cc-h-bars') && has('cc-h-hf') && has('cc-h-df'));
  ok('歷史圖容器（P15）', has('cc-h-hist'));

  // 網站連結（v7.4）
  const site = document.getElementById('cc-h-site');
  ok('標頭網站連結 🌐', !!site && site.getAttribute('href') === 'https://claimcountry.world/');

  // 資料層
  ok('schema >= 2', Number(localStorage.getItem('c c h:schema')) >= 2);
  ok('localStorage 可用', (function () { try { localStorage.setItem('c c h:test', '1'); localStorage.removeItem('c c h:test'); return true; } catch (e) { return false; } })());
  ok('dispatchEvent 可用', typeof dispatchEvent === 'function');

  // 頁面元素（有就驗，沒有不算失敗）
  const claimBtn = document.querySelector('button.claim') ||
    [...document.querySelectorAll('button')].some(b => /^(防守|佔領|解放|攻擊)/.test((b.textContent || '').trim()));
  ok('claim 按鈕（或備援）', !!claimBtn);
  ok('目標標記 .target-mark（P17）', !!document.querySelector('.target-mark') || document.querySelector('button.claim') === null);

  const pass = R.filter(x => x.startsWith('PASS')).length;
  const total = R.length;
  R.push('---- ' + pass + '/' + total + ' PASS ----');
  console.log(R.join('\n'));
  return R;
})();

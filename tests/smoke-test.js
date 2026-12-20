// N16/M15 冒煙測試：在已載入助手的頁面 DevTools console 貼上執行（或由自動化注入）
(async function () {
  const R = [];
  const ok = (name, cond) => R.push((cond ? 'PASS ' : 'FAIL ') + name);
  ok('面板存在', !!document.getElementById('cc-helper-ui'));
  ok('配額列存在', !!document.getElementById('cc-h-quota'));
  ok('統計列存在', !!document.getElementById('cc-h-stat'));
  ok('日誌列存在', !!document.getElementById('cc-h-log'));
  ok('速度滑桿', !!document.getElementById('cc-h-cps'));
  ok('12 個開關', ['cc-h-join', 'cc-h-switch', 'cc-h-next', 'cc-h-rest', 'cc-h-vote', 'cc-h-notify', 'cc-h-rotate', 'cc-h-attack', 'cc-h-ally', 'cc-h-chat', 'cc-h-allyapply', 'cc-h-allyassist'].every(id => document.getElementById(id)));
  ok('匯出/匯入按鈕', !!document.getElementById('cc-h-exp') && !!document.getElementById('cc-h-imp'));
  ok('M10 CSV 按鈕', !!document.getElementById('cc-h-csv'));
  ok('M11 自訂鍵按鈕', !!document.getElementById('cc-h-keys'));
  ok('M4 進度條', !!document.getElementById('cc-h-bars') && !!document.getElementById('cc-h-hf') && !!document.getElementById('cc-h-df'));
  ok('M9 schema 已寫入', localStorage.getItem('c c h:schema') === '1');
  ok('迷你圖示存在', !!document.getElementById('cc-h-mini'));
  ok('標題列（拖曳）', !!document.getElementById('cc-h-head'));
  ok('claim 按鈕（或備援）', !!document.querySelector('button.claim') || [...document.querySelectorAll('button')].some(b => /^(防守|佔領|解放|攻擊)/.test((b.textContent || '').trim())));
  ok('localStorage 可用', (function () { try { localStorage.setItem('c c h:test', '1'); localStorage.removeItem('c c h:test'); return true; } catch (e) { return false; } })());
  ok('dispatchEvent 可用', typeof dispatchEvent === 'function');
  console.log(R.join('\n'));
  return R;
})();

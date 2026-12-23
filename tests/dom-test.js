#!/usr/bin/env node
// Q22 / V2：用 jsdom 在本地 mock 頁跑端到端測試（不需要真站、不需要瀏覽器）
// node tests/dom-test.js
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'tests', 'mock.html'), 'utf8');
const src = fs.readFileSync(path.join(root, 'cc-helper.user.js'), 'utf8');

const sleep = ms => new Promise(r => setTimeout(r, ms));
// O7：條件等待（取代固定 sleep，避免計時邊界 flaky）
const waitUntil = async (fn, ms = 5000, step = 100) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(step); } return false; };
const R = [];
const ok = (name, cond) => R.push((cond ? 'PASS ' : 'FAIL ') + name);

(async () => {
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    url: 'https://claimcountry.world/',
    pretendToBeVisual: true,
  });
  const w = dom.window;
  const d = w.document;
  w.PointerEvent = w.MouseEvent; // jsdom 沒有 PointerEvent

  // jsdom 沒有版面：補上 offsetParent / getBoundingClientRect 讓助手看得到按鈕
  Object.defineProperty(w.HTMLElement.prototype, 'offsetParent', { get() { return this.parentNode || w.document.body; } });
  w.HTMLElement.prototype.getBoundingClientRect = function () {
    return { x: 100, y: 100, width: 80, height: 30, top: 100, left: 100, right: 180, bottom: 130, toJSON() {} };
  };

  // 注入 userscript
  w.eval(src);

  const $ = id => d.getElementById(id);
  const logText = () => $('log').textContent;
  const goBtn = () => $('cc-h-go');

  ok('面板建立', !!$('cc-helper-ui'));
  ok('標題顯示版本 v8', /v\d+\.\d+$/.test(($('cc-h-head')?.querySelector('b')?.textContent || '').trim()));
  ok('14 個開關', ['cc-h-join', 'cc-h-switch', 'cc-h-next', 'cc-h-rest', 'cc-h-vote', 'cc-h-notify', 'cc-h-rotate', 'cc-h-attack', 'cc-h-ally', 'cc-h-chat', 'cc-h-allyapply', 'cc-h-allyassist', 'cc-h-alien', 'cc-h-alienpause'].every(id => !!$(id)));
  ok('按鈕列（P1/P8/P9/P13/P14/Q18）', ['cc-h-reset', 'cc-h-logall', 'cc-h-backup', 'cc-h-selftest', 'cc-h-diag', 'cc-h-hook'].every(id => !!$(id)));
  ok('按鈕列（Q23/Q25/Q29）', ['cc-h-sched', 'cc-h-report', 'cc-h-stats'].every(id => !!$(id)));
  ok('W8 低調模式開關', !!$('cc-h-stealth'));
  ok('W20 上限守衛開關', !!$('cc-h-guard'));
  ok('X8 自訂上限按鈕', !!$('cc-h-caps'));
  ok('X7 投票策略開關', !!$('cc-h-votesmart'));
  ok('W21 進階開關收合（details）', !!$('cc-h-adv') && $('cc-h-adv').tagName === 'DETAILS');
  ok('W21 面板可滾動', (function () { const el = $('cc-helper-ui'); const cs = w.getComputedStyle(el); return cs.maxHeight !== 'none' || (el.style.maxHeight || '').length > 0; })());
  ok('Y9 分頁存在（主頁/工具/日誌）', !!$('cc-h-tab1') && !!$('cc-h-gA') && !!$('cc-h-gB') && !!$('cc-h-gC'));
  $('cc-h-tab2').click();
  ok('Y9 切到工具頁', $('cc-h-gB').style.display !== 'none' && $('cc-h-gA').style.display === 'none');
  $('cc-h-tab1').click();
  ok('Y5 成功率條存在', !!$('cc-h-ratef'));
  // Z7：自動加入求助只按 div.invite.help 的 JOIN（不按 .invite.claimed 的 SHARE）
  w.__showInvite(true, true);
  await waitUntil(() => (w.__joins || []).includes('help'), 6000);
  ok('Z7 只按 help JOIN（joins=' + JSON.stringify(w.__joins || []) + '）', (w.__joins || []).includes('help') && !(w.__joins || []).includes('share'));
  ok('W8 低調模式 → 面板半透明', (function () { const el = $('cc-h-stealth'); el.checked = true; el.onchange(); const o = $('cc-helper-ui').style.opacity; el.checked = false; el.onchange(); return o === '0.35'; })());
  ok('網站連結 🌐', $('cc-h-site')?.getAttribute('href') === 'https://claimcountry.world/');

  // P1 重置
  $('cc-h-reset').click();
  ok('P1 重置 → hourly 0', JSON.parse(w.localStorage.getItem('c c h:hourly')).n === 0);

  // 開始 → 應該對 button.claim 送 pointerdown（等至少 3 次，CI 較慢也不 flaky）
  goBtn().click();
  await waitUntil(() => (logText().match(/claim pointerdown/g) || []).length >= 3, 9000);
  const clickedClaim = (logText().match(/claim pointerdown/g) || []).length;
  ok('開始後有送出 claim pointerdown（' + clickedClaim + ' 次）', clickedClaim > 0);
  // AD2：懸賞任務自動加入
  w.__showBounty(true);
  await waitUntil(() => (w.__bounty || []).includes('join'), 12000);
  ok('AD2 自動加入懸賞（bounty=' + JSON.stringify(w.__bounty || []) + '）', (w.__bounty || []).includes('join'));
  {
    const bq = JSON.parse(w.localStorage.getItem('c c h:bounty') || 'null');
    ok('AD3 懸賞目標與倒數已記錄（' + (bq && bq.name) + '）', !!(bq && bq.name === '希臘' && bq.until > Date.now()));
  }
  w.__showBounty(false);
  goBtn().click();
  await sleep(300);
  ok('停止後按鈕文字回到開始', /^(開始|Start)$/.test(goBtn().textContent.trim()));
  // W17：連續點擊座標不可相同（遊戲 PP/NP 會累計同座標連續次數）
  const coords = [...logText().matchAll(/claim pointerdown @(\d+),(\d+)/g)].map(m => [+m[1], +m[2]]);
  let allDiff = coords.length >= 2;
  for (let i = 1; i < coords.length; i++) {
    if (Math.abs(coords[i][0] - coords[i - 1][0]) <= 3 && Math.abs(coords[i][1] - coords[i - 1][1]) <= 3) allDiff = false;
  }
  ok('W17 反偵測：連續點擊座標不重複（' + coords.length + ' 點）', allDiff);

  // P18 外星人模式
  $('alienBtn').click(); // 開 overlay
  await sleep(100);
  goBtn().click();
  await sleep(1600);
  const shipClicks = (logText().match(/ship pointerdown/g) || []).length;
  ok('P18 外星人：對母艦送出 pointerdown（' + shipClicks + ' 次）', shipClicks > 0);
  ok('P18 狀態列顯示外星人模式', /外星人模式/.test($('cc-h-status').textContent));
  goBtn().click();
  await sleep(200);
  $('alienBtn').click(); // 關 overlay

  // Q6 保護倒數（45s → 原地等）
  $('modeBtn').click(); // → 受保護 45s後可進攻
  await sleep(100);
  goBtn().click();
  await sleep(900);
  ok('Q6 保護倒數 → 狀態顯示保護中', /保護中/.test($('cc-h-status').textContent));
  goBtn().click();
  await sleep(200);

  // P17 不是目標 → 點 .target-mark
  $('modeBtn').click(); // → 不是目標
  await sleep(100);
  goBtn().click();
  await sleep(1500);
  ok('P17 不是目標 → 點目標標記', /target-mark clicked/.test(logText()));
  goBtn().click();
  await sleep(200);

  // 自測按鈕
  $('cc-h-selftest').click();
  await waitUntil(() => /8\/8 PASS/.test($('cc-h-log').textContent), 3000);
  ok('P13 自測 8/8', /8\/8 PASS/.test($('cc-h-log').textContent));

  // ── W12：Q23 排程外（另開一個 jsdom，預先寫入排程）──
  const dom2 = new JSDOM(html, { runScripts: 'dangerously', url: 'https://claimcountry.world/', pretendToBeVisual: true });
  const w2 = dom2.window;
  w2.PointerEvent = w2.MouseEvent;
  Object.defineProperty(w2.HTMLElement.prototype, 'offsetParent', { get() { return this.parentNode || w2.document.body; } });
  w2.HTMLElement.prototype.getBoundingClientRect = function () {
    return { x: 100, y: 100, width: 80, height: 30, top: 100, left: 100, right: 180, bottom: 130, toJSON() {} };
  };
  const h = new Date().getHours();
  const sched = String((h + 2) % 24).padStart(2, '0') + ':00-' + String((h + 3) % 24).padStart(2, '0') + ':00';
  w2.localStorage.setItem('c c h:schedule', JSON.stringify(sched));
  w2.eval(src);
  w2.document.getElementById('cc-h-go').click();
  await sleep(1200);
  ok('Q23 排程外 → 狀態顯示排程外（' + sched + '）', /排程外/.test(w2.document.getElementById('cc-h-status').textContent));
  w2.close();

  // ── W18：自主監看（autoRun=true，不按 F4 也要自己開始）──
  const dom3 = new JSDOM(html, { runScripts: 'dangerously', url: 'https://claimcountry.world/', pretendToBeVisual: true });
  const w3 = dom3.window;
  w3.PointerEvent = w3.MouseEvent;
  Object.defineProperty(w3.HTMLElement.prototype, 'offsetParent', { get() { return this.parentNode || w3.document.body; } });
  w3.HTMLElement.prototype.getBoundingClientRect = function () {
    return { x: 100, y: 100, width: 80, height: 30, top: 100, left: 100, right: 180, bottom: 130, toJSON() {} };
  };
  w3.localStorage.setItem('c c h:autoRun', 'true');
  w3.eval(src);
  await waitUntil(() => /^(停止|Stop)$/.test(w3.document.getElementById('cc-h-go').textContent.trim()), 5000);
  ok('W18 自主監看 → 不按 F4 自動開始', /^(停止|Stop)$/.test(w3.document.getElementById('cc-h-go').textContent.trim()));
  await waitUntil(() => /claim pointerdown/.test(w3.document.getElementById('log').textContent), 3000);
  ok('W18 自主監看 → 有送出 claim pointerdown', /claim pointerdown/.test(w3.document.getElementById('log').textContent));
  w3.document.getElementById('cc-h-go').click();
  await sleep(300);
  ok('W18 手動停止後不會自動重啟', /^(開始|Start)$/.test(w3.document.getElementById('cc-h-go').textContent.trim()));
  w3.close();

  // ── W19：上限封鎖期（autoRun=true 但 capUntil 未到 → 不可自動開始）──
  const dom4 = new JSDOM(html, { runScripts: 'dangerously', url: 'https://claimcountry.world/', pretendToBeVisual: true });
  const w4 = dom4.window;
  w4.PointerEvent = w4.MouseEvent;
  Object.defineProperty(w4.HTMLElement.prototype, 'offsetParent', { get() { return this.parentNode || w4.document.body; } });
  w4.HTMLElement.prototype.getBoundingClientRect = function () {
    return { x: 100, y: 100, width: 80, height: 30, top: 100, left: 100, right: 180, bottom: 130, toJSON() {} };
  };
  w4.localStorage.setItem('c c h:autoRun', 'true');
  w4.localStorage.setItem('c c h:capUntil', JSON.stringify(Date.now() + 30 * 60 * 1000));
  w4.eval(src);
  await waitUntil(() => /達上限/.test(w4.document.getElementById('cc-h-status').textContent), 5000);
  await sleep(300);
  ok('W19 上限封鎖期內不自動開始', /^(開始|Start)$/.test(w4.document.getElementById('cc-h-go').textContent.trim()));
  ok('W19 狀態顯示「達上限，N 分後自動恢復」', /達上限/.test(w4.document.getElementById('cc-h-status').textContent));
  w4.close();

  // ── W12：假 WebSocket 模擬 me 事件（Q7 配額顯示 / Q8 why 代碼 / delta 計入）──
  const dom5 = new JSDOM(html, { runScripts: 'dangerously', url: 'https://claimcountry.world/', pretendToBeVisual: true });
  const w5 = dom5.window;
  w5.PointerEvent = w5.MouseEvent;
  Object.defineProperty(w5.HTMLElement.prototype, 'offsetParent', { get() { return this.parentNode || w5.document.body; } });
  w5.HTMLElement.prototype.getBoundingClientRect = function () {
    return { x: 100, y: 100, width: 80, height: 30, top: 100, left: 100, right: 180, bottom: 130, toJSON() {} };
  };
  w5.WebSocket = class {
    constructor() { this._ls = {}; this.readyState = 1; }
    addEventListener(t, f) { (this._ls[t] = this._ls[t] || []).push(f); }
    send(d) { this._sent = d; }
    _emit(t, ev) { (this._ls[t] || []).forEach(f => f(ev)); }
  };
  Object.defineProperty(w5.HTMLElement.prototype, 'innerText', { get() { return this.textContent; }, configurable: true });
  let parseCount = 0;
  const origParse = w5.JSON.parse;
  w5.JSON.parse = function (...a) { parseCount++; return origParse.apply(this, a); };
  w5.localStorage.setItem('c c h:notify', 'true');
  w5.localStorage.setItem('c c h:webhook', JSON.stringify('http://example.test/hook, https://api.telegram.org/botTOKEN/sendMessage?chat_id=12345'));
  const fetchCalls = [];
  w5.fetch = (url, opts) => { fetchCalls.push({ url: String(url), body: opts && opts.body ? String(opts.body) : '' }); return Promise.resolve({ ok: true }); };
  w5.eval(src);
  const ws5 = new w5.WebSocket();
  ws5.send('42["c",[]]');
  parseCount = 0;
  for (let i = 0; i < 5; i++) ws5._emit('message', { data: '42["state",{"big":[1,2,3,4,5]}]' });
  ok('O2 非 me 封包不 JSON.parse（parse 次數 ' + parseCount + '）', parseCount === 0);
  ws5._emit('message', { data: '42["me",{"left":59,"total":659,"canClick":true,"capIn":30000}]' });
  await sleep(150);
  const q5 = w5.document.getElementById('cc-h-quota').textContent;
  ok('Q7 配額顯示 小時池＋每日池（' + q5 + '）', /59/.test(q5) && /600/.test(q5));
  ws5._emit('message', { data: '42["me",{"left":0,"total":0,"canClick":false,"why":"bot"}]' });
  await sleep(150);
  ok('Q8 why=bot → 中文顯示', /疑似機器人 5m|bot\? 5m/.test(w5.document.getElementById('cc-h-quota').textContent));
  ws5._emit('message', { data: '42["me",{"left":59,"total":659,"canClick":true}]' });
  await sleep(100);
  ok('Q8 恢復後 why 清除', !/原因:/.test(w5.document.getElementById('cc-h-quota').textContent));
  // W22 / W22b：控制度要取「目前看的國家」，不能被「被攻擊中」清單列（.lrow）蓋掉
  const lrow5 = w5.document.createElement('div'); lrow5.className = 'lrow'; lrow5.textContent = '台灣正在被攻擊（控制度20%）';
  w5.document.body.appendChild(lrow5);
  w5.document.getElementById('claim').textContent = '防守 為 測試國 守住 · 控制度 42%';
  await waitUntil(() => /控制度 42%/.test(w5.document.getElementById('cc-h-quota').textContent), 5000);
  const q5b = w5.document.getElementById('cc-h-quota').textContent;
  ok('W22 控制度顯示目前國家（' + q5b + '）', /控制度 42%/.test(q5b) && !/控制度 20%/.test(q5b));
  // X1 / X2：對方進攻中、Frenzy
  const dX = w5.document.createElement('div'); dX.textContent = '對方停手5秒後你就能進攻 ⚡ 狂熱進行中：佔領1.5倍，無保護，佔領之間無需等待';
  w5.document.body.appendChild(dX);
  await sleep(2600);
  await sleep(2400); // O1：等 setSoon 2 秒 flush 完再讀 localStorage
  const logX = w5.localStorage.getItem('c c h:log') || '';
  ok('X1 偵測「對方正在進攻」', /X1 對方正在進攻/.test(logX));
  ok('X2 偵測「⚡ 狂熱進行中」', /X2 ⚡ 狂熱開始/.test(logX));
  ok('V4 webhook 推播（' + fetchCalls.length + ' 次）', fetchCalls.some(c => c.url === 'http://example.test/hook' && /狂熱/.test(c.body)));
  ok('Y17 Telegram 格式（form: chat_id + text）', fetchCalls.some(c => /api\.telegram\.org\/botTOKEN\/sendMessage$/.test(c.url) && /^chat_id=12345&text=/.test(c.body) && /%E7%8B%82%E7%86%B1/.test(c.body)));
  // X4：控制度變化兩次 → 曲線出現
  w5.document.getElementById('claim').textContent = '防守 為 測試國 守住 · 控制度 30%';
  await sleep(2600);
  ok('X4 控制度曲線容器', !!w5.document.getElementById('cc-h-hold') && /polyline/.test(w5.document.getElementById('cc-h-hold').innerHTML));
  w5.close();

  // ── O22：重置後待寫入（setSoon）不得把舊計數蓋回來 ──
  const dom6 = new JSDOM(html, { runScripts: 'dangerously', url: 'https://claimcountry.world/', pretendToBeVisual: true });
  const w6 = dom6.window;
  w6.PointerEvent = w6.MouseEvent;
  Object.defineProperty(w6.HTMLElement.prototype, 'offsetParent', { get() { return this.parentNode || w6.document.body; } });
  w6.HTMLElement.prototype.getBoundingClientRect = function () {
    return { x: 100, y: 100, width: 80, height: 30, top: 100, left: 100, right: 180, bottom: 130, toJSON() {} };
  };
  w6.WebSocket = class {
    constructor() { this._ls = {}; this.readyState = 1; }
    addEventListener(t, f) { (this._ls[t] = this._ls[t] || []).push(f); }
    send(d) { this._sent = d; }
    _emit(t, ev) { (this._ls[t] || []).forEach(f => f(ev)); }
  };
  w6.eval(src);
  const ws6 = new w6.WebSocket();
  ws6.send('42["c",[]]');
  w6.document.getElementById('cc-h-go').click();
  await sleep(500);
  ws6._emit('message', { data: '42["me",{"left":59,"total":659,"canClick":true}]' });
  await sleep(200);
  ws6._emit('message', { data: '42["me",{"left":57,"total":657,"canClick":true}]' });
  await sleep(300);
  w6.document.getElementById('cc-h-go').click(); // stop
  await sleep(200);
  w6.document.getElementById('cc-h-reset').click();
  await sleep(2600); // 等 2 秒 flush 週期過去
  const afterReset = JSON.parse(w6.localStorage.getItem('c c h:hourly') || 'null');
  ok('O22 重置後 flush 不會蓋回舊計數（hourly n=' + (afterReset && afterReset.n) + '）', afterReset && afterReset.n === 0);
  w6.close();

  // ── X14：智慧防守（本國 100% 就不點，改打目標國）──
  const dom7 = new JSDOM(html, { runScripts: 'dangerously', url: 'https://claimcountry.world/', pretendToBeVisual: true });
  const w7 = dom7.window;
  w7.PointerEvent = w7.MouseEvent;
  Object.defineProperty(w7.HTMLElement.prototype, 'offsetParent', { get() { return this.parentNode || w7.document.body; } });
  w7.HTMLElement.prototype.getBoundingClientRect = function () {
    return { x: 100, y: 100, width: 80, height: 30, top: 100, left: 100, right: 180, bottom: 130, toJSON() {} };
  };
  w7.eval(src);
  const c7 = w7.document.getElementById('claim');
  c7.textContent = '防守 為 測試國 守住';
  const hold7 = w7.document.createElement('div'); hold7.textContent = '控制度 100%'; w7.document.body.appendChild(hold7);
  w7.document.getElementById('cc-h-go').click();
  await sleep(2400);
  const clicks100 = (w7.document.getElementById('log').textContent.match(/claim pointerdown/g) || []).length;
  ok('X14 本國 100% 不點（clicks=' + clicks100 + '）', clicks100 === 0);
  hold7.textContent = '控制度 50%';
  await waitUntil(() => (w7.document.getElementById('log').textContent.match(/claim pointerdown/g) || []).length > 0, 8000);
  const clicks50 = (w7.document.getElementById('log').textContent.match(/claim pointerdown/g) || []).length;
  ok('X14 被攻擊（50%）會點（clicks=' + clicks50 + '）', clicks50 > 0);
  w7.close();

  // ── AA16：Turnstile 偵測（Z11 紅框＋狀態）───────────────
  {
    const dom8 = new JSDOM(html, { runScripts: 'dangerously', url: 'https://claimcountry.world/', pretendToBeVisual: true });
    const w8 = dom8.window;
    w8.PointerEvent = w8.MouseEvent;
    Object.defineProperty(w8.HTMLElement.prototype, 'offsetParent', { get() { return this.parentNode || w8.document.body; } });
    w8.HTMLElement.prototype.getBoundingClientRect = function () {
      return { x: 100, y: 100, width: 80, height: 30, top: 100, left: 100, right: 180, bottom: 130, toJSON() {} };
    };
    w8.eval(src);
    w8.document.getElementById('cc-h-go').click();
    await sleep(700);
    w8.__showTs(true);
    await waitUntil(() => /Turnstile/.test(w8.document.getElementById('cc-h-status').textContent), 6000);
    ok('AA16 Turnstile 偵測 → 狀態顯示 Turnstile', /Turnstile/.test(w8.document.getElementById('cc-h-status').textContent));
    const bc = String(w8.document.getElementById('cc-helper-ui').style.borderColor || '');
    ok('AA16 Z11 Turnstile 面板紅框（' + bc + '）', bc.includes('255') || bc === '#ff7b72');
    w8.__showTs(false);
    await waitUntil(() => !w8.document.getElementById('cc-helper-ui').style.borderColor, 8000);
    ok('AA16 Turnstile 通過後紅框清除', !w8.document.getElementById('cc-helper-ui').style.borderColor);
    w8.close();
  }

  // ── AA13 各國控制度清單（用 mock 的 .lrow 兩列）──────────
  $('cc-h-tab2').click();
  ok('AA9/AA13/AA15 按鈕存在', ['cc-h-filter', 'cc-h-nations', 'cc-h-replay', 'cc-h-profiles'].every(id => !!$(id)));
  $('cc-h-nations').click();
  await waitUntil(() => !!d.getElementById('cc-h-nations-box'), 6000);
  const nbox = d.getElementById('cc-h-nations-box');
  const nrows = nbox ? nbox.querySelectorAll('.cc-h-nrow').length : 0;
  ok('AA13 各國清單列出 2 國（' + nrows + '）', nrows === 2);
  if (nbox) nbox.remove();
  // AA15 事件回放
  $('cc-h-replay').click();
  ok('AA15 事件回放面板開啟', !!d.getElementById('cc-h-replay-box'));
  d.getElementById('cc-h-replay-box').remove();
  $('cc-h-tab1').click();

  const pass = R.filter(x => x.startsWith('PASS')).length;
  const total = R.length;
  R.push('---- ' + pass + '/' + total + ' PASS ----');
  console.log(R.join('\n'));
  w.close();
  process.exit(pass === total ? 0 : 1);
})().catch(e => {
  console.error('dom-test crashed:', e);
  process.exit(1);
});

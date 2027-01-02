#!/usr/bin/env node
// 靜態檢查：不開瀏覽器也能在 CI 跑
// node tests/static-check.js
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const R = [];
const ok = (name, cond) => R.push((cond ? 'PASS ' : 'FAIL ') + name);
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

const user = read('cc-helper.user.js');
const content = read('extension/content.js');
const manifest = JSON.parse(read('extension/manifest.json'));

// 版本一致
const usVer = (user.match(/\/\/ @version\s+([\d.]+)/) || [])[1];
const constVer = (user.match(/const VERSION = '([\d.]+)';/) || [])[1];
ok('userscript @version 存在', !!usVer);
ok('userscript VERSION 與 @version 一致', usVer === constVer);
ok('manifest version 與 userscript 一致', manifest.version === usVer);

// content.js 必須與 userscript 同步
ok('extension/content.js 與 userscript 相同', content === user);

// manifest 基本欄位
ok('manifest_version 3', manifest.manifest_version === 3);
ok('matches 含主網域', manifest.content_scripts[0].matches.includes('https://claimcountry.world/*'));
ok('matches 含 www', manifest.content_scripts[0].matches.includes('https://www.claimcountry.world/*'));
ok('world: MAIN', manifest.content_scripts[0].world === 'MAIN');
ok('action 已設定（點圖示開站）', !!manifest.action);
ok('background service_worker', manifest.background && manifest.background.service_worker === 'background.js');
ok('homepage_url 指向遊戲站', manifest.homepage_url === 'https://claimcountry.world/');
ok('icon 檔存在', ['icon16.png', 'icon48.png', 'icon128.png'].every(f => fs.existsSync(path.join(root, 'extension', f))));
ok('background.js 會開 claimcountry.world', read('extension/background.js').includes('https://claimcountry.world/'));

// userscript 標頭
ok('@match 主網域', user.includes('// @match        https://claimcountry.world/*'));
ok('@match www', user.includes('// @match        https://www.claimcountry.world/*'));

// 關鍵選擇器 / 功能存在
const needles = [
  ['button.claim', 'claim 按鈕'],
  ['div.lrow', '被攻擊清單'],
  ['.target-mark', 'P17 目標標記'],
  ['.alien-ov.show', 'P18 外星人面板偵測'],
  ['button.alien-pill', 'P18 對抗外星人按鈕'],
  ['button.ship', 'P18 母艦按鈕'],
  ['.ab-mine', 'P18 剩餘點選'],
  ['cc-h-site', 'v7.4 網站連結'],
  ['cc-h-alienpause', 'P18 暫停開關'],
  ['cc-h-reset', 'P1 重置'],
  ['cc-h-selftest', 'P13 自測'],
  ['cc-h-diag', 'P14 診斷'],
  ['cc-h-backup', 'P9 備份'],
  ['cc-h-logall', 'P8 日誌'],
  ['cc-h-hist', 'P15 歷史圖'],
  ['const SCHEMA = 2;', 'schema 2 遷移'],
  ["T.title = T.title.replace(", 'v7.6 標題動態版本'],
  ['@updateURL', 'Q3 自動更新 URL'],
  ['BroadcastChannel', 'Q5 多分頁同步'],
  ['waitMs', 'Q6 保護倒數解析'],
  ['Q7 配額預測', 'Q7 配額預測'],
  ['S.why', 'Q8 失敗原因'],
  ['Q9 整點重置', 'Q9 事件提醒'],
  ['raw.settings', 'Q4 備份還原'],
];
for (const [needle, label] of needles) ok(label + ' 存在', user.includes(needle));
ok('Q2 右鍵選單（background.js）', read('extension/background.js').includes('contextMenus'));
ok('manifest 有 contextMenus 權限', Array.isArray(manifest.permissions) && manifest.permissions.includes('contextMenus'));
ok('Q15 default_locale 已設', manifest.default_locale === 'zh_TW');
ok('Q15 name 用 __MSG__', manifest.name === '__MSG_appName__');
ok('Q15 _locales zh_TW/en 存在', fs.existsSync(path.join(root, 'extension/_locales/zh_TW/messages.json')) && fs.existsSync(path.join(root, 'extension/_locales/en/messages.json')));
ok('Q14 options 頁存在', fs.existsSync(path.join(root, 'extension/options.html')) && fs.existsSync(path.join(root, 'extension/options.js')) && manifest.options_page === 'options.html');
ok('Q12 mock 測試頁存在', fs.existsSync(path.join(root, 'tests/mock.html')));
ok('Q18 webhook 按鈕存在', user.includes('cc-h-hook') && user.includes('S.webhook'));
ok('Q20 多語系補齊', ['nl', 'vi', 'th', 'id', 'uk', 'hi'].every(l => user.includes("LANG.startsWith('" + l + "')")));
ok('Q23 排程', user.includes('cc-h-sched') && user.includes('function inSchedule'));
ok('Q24 手機 UX CSS', user.includes('@media(max-width:360px)'));
ok('Q25 一鍵回報', user.includes('cc-h-report') && user.includes('issues/new'));
ok('Q29 統計頁', user.includes('cc-h-stats') && user.includes('function showStats'));
ok('Q28 權重選國', user.includes('cc-h-score') && user.includes('Q28 權重'));
ok('Q21 popup 存在', fs.existsSync(path.join(root, 'extension/popup.html')) && manifest.action.default_popup === 'popup.html');
ok('Q26 Pages 首頁存在', fs.existsSync(path.join(root, 'docs/index.html')));
ok('W1 選擇器健康檢查', user.includes('function healthCheck'));
ok('W2 按 class/aria-label 找按鈕', user.includes('button[class*="claim"'));
ok('W3 外星人週期統計', user.includes('W3 外星人週期統計'));
ok('W4 hist 月輪轉', user.includes('histMonths'));
ok('W5 全設定匯出', user.includes('webhook: S.webhook, schedule: S.schedule'));
ok('W6 保護倒數 UI', user.includes('W6 保護倒數'));
ok('W7 手機震動', user.includes('navigator.vibrate'));
ok('W8 低調模式', user.includes('cc-h-stealth'));
ok('W10 有新版提示', user.includes('W10 有新版'));
ok('W11 SVG 折線圖', user.includes('polyline'));
ok('W9 擴充徽章 bridge', fs.existsSync(path.join(root, 'extension/bridge.js')) && manifest.content_scripts.some(c => c.js.includes('bridge.js')) && read('extension/background.js').includes('setBadgeText'));
ok('W13 日/韓 README', fs.existsSync(path.join(root, 'README.ja.md')) && fs.existsSync(path.join(root, 'README.ko.md')));
ok('W14 商店文件', fs.existsSync(path.join(root, 'docs/STORE.md')) && fs.existsSync(path.join(root, 'docs/PRIVACY.md')));
ok('W15 issue/PR 模板', fs.existsSync(path.join(root, '.github/ISSUE_TEMPLATE/bug_report.yml')) && fs.existsSync(path.join(root, '.github/PULL_REQUEST_TEMPLATE.md')));
ok('W16 Dependabot', fs.existsSync(path.join(root, '.github/dependabot.yml')));
ok('W12 dom-test 有排程測試', fs.readFileSync(path.join(root, 'tests/dom-test.js'), 'utf8').includes('Q23 排程外'));
ok('W18 自主監看開關', user.includes('cc-h-autorun') && user.includes('W18 自主監看'));
ok('W18 dom-test 有自主監看測試', fs.readFileSync(path.join(root, 'tests/dom-test.js'), 'utf8').includes('W18 自主監看'));
ok('W19 上限封鎖期', user.includes('function setCapUntil') && user.includes('capUntil') && user.includes('W19'));
ok('W19 dom-test 有封鎖期測試', fs.readFileSync(path.join(root, 'tests/dom-test.js'), 'utf8').includes('W19 上限封鎖期內不自動開始'));
ok('W20 配額顯示（小時池＋每日池）', user.includes('＋每日') && user.includes('cc-h-guard'));
ok('W20 上限守衛可關閉', user.includes('S.guard && S.hourly.n >= S.hourlyCap') && user.includes("bindToggle('cc-h-guard'"));
ok('W17 反偵測強化', user.includes('cc-h-anti') && user.includes('S.antiDetect') && user.includes('lastClick'));
ok('W17 why 代碼對應', user.includes('WHY_TEXT') && user.includes("bot: 300000"));
ok('W17 dom-test 有座標不重複測試', fs.readFileSync(path.join(root, 'tests/dom-test.js'), 'utf8').includes('W17 反偵測'));
ok('W12 dom-test 有 me 事件測試', fs.readFileSync(path.join(root, 'tests/dom-test.js'), 'utf8').includes('Q7 配額顯示 小時池'));
ok('W21 面板可滾動＋進階收合', user.includes('cc-h-adv') && user.includes('overflow-y:auto') && user.includes("store.get('advOpen'"));
ok('W22 佔領進度＋成功通知', user.includes('W22 佔領進度') && user.includes('W22 佔領成功') && user.includes('S.hold'));
ok('X1 5 秒接手偵測', user.includes('X1 對方正在進攻'));
ok('X2 Frenzy 事件模式', user.includes('X2 ⚡ 狂熱開始') && user.includes('S.frenzy'));
ok('X3 佔領成功後換目標', user.includes('X3：成功後立刻換下一個目標'));
ok('X4 控制度曲線', user.includes('renderHold') && user.includes('holdHist'));
ok('X5 佔領紀錄', user.includes('S.claims') && user.includes('store.set(\'claims\''));
ok('X6 任務進度', user.includes('X6 任務進度'));
ok('X8 自訂上限', user.includes('cc-h-caps') && user.includes('S.hourlyCap'));
ok('X10 佔領成功率', user.includes('成功率'));
ok('X7 投票策略', user.includes('cc-h-votesmart') && user.includes('X7 投給最低控制度'));
ok('X11 保護期倒數常駐', user.includes('X11：不管倒數長短'));
ok('O1 localStorage 合併寫入', user.includes('setSoon') && user.includes('flushSoon'));
ok('O2 只 parse me 封包', user.includes('42["me"') && user.includes('indexOf(\'42["me"\') !== 0'));
ok('O3 pageText 用 textContent', user.includes("(el && el.textContent)"));
ok('O4/O16 DOM 寫入節流', user.includes('function stat(force)') && user.includes('function refreshBars(force)'));
ok('O5 按鈕快取', user.includes('function qButtons()'));
ok('O6 MutationObserver', user.includes('MutationObserver'));
ok('O10 waitForEl', user.includes('function waitForEl'));
ok('O11 refillTiers 速度上限', user.includes('tierCap'));
ok('O12 Frenzy 預告', user.includes('狂熱 15 分鐘後開始'));
ok('O13 外星人預告', user.includes('外星人入侵即將開始'));
ok('O15 任務真實進度', user.includes('S.missions'));
ok('O18 WHY_TEXT 多語', user.includes('LANG.startsWith(\'zh\')') && user.includes('WHY_TEXT'));
ok('O19 建置腳本', fs.existsSync(path.join(root, 'scripts/build.mjs')));
ok('O20 dom-test 有 O2 測試', fs.readFileSync(path.join(root, 'tests/dom-test.js'), 'utf8').includes('O2 非 me 封包不 JSON.parse'));
ok('O21 invalidateButtons 有被呼叫', (user.match(/invalidateButtons\(\)/g) || []).length >= 3);
ok('V4 dom-test 有 webhook 推播測試', fs.readFileSync(path.join(root, 'tests/dom-test.js'), 'utf8').includes('V4 webhook 推播'));
ok('O22 flushNow 防覆蓋', user.includes('store.flushNow = flushSoon') && user.includes('O22'));
ok('O22 dom-test 有回歸測試', fs.readFileSync(path.join(root, 'tests/dom-test.js'), 'utf8').includes('O22 重置後 flush'));
ok('O24 ID lint 存在', fs.existsSync(path.join(root, 'tests/lint-ids.js')));
ok('O24 build 會跑 lint', read('scripts/build.mjs').includes('lint-ids.js'));
ok('O24 CI 會跑 lint', read('.github/workflows/ci.yml').includes('lint-ids.js'));
ok('X14 智慧防守', user.includes('cc-h-smartdef') && user.includes('X14 本國控制度 '));
ok('X14 dom-test 有測試', fs.readFileSync(path.join(root, 'tests/dom-test.js'), 'utf8').includes('X14 本國 100% 不點'));
ok('W22b 控制度只取目前國家', user.includes('function readHold') && user.includes("querySelectorAll('div.lrow')"));
ok('W22b dom-test 有 lrow 測試', fs.readFileSync(path.join(root, 'tests/dom-test.js'), 'utf8').includes('W22 控制度顯示目前國家'));
ok('Y1 readHold 多來源', user.includes("src: 'claim-parent-'") && user.includes('holdSrc'));
ok('Y2 佔領紀錄含國名', user.includes('function nameOfClaim'));
ok('Y4 事件日曆', user.includes('frenzyHist') && user.includes('Y4 事件日曆'));
ok('Y6 自適應守攻', user.includes('cc-h-adaptive') && user.includes('defendCut'));
ok('Y7 保護期投票', user.includes('Y7：保護期空檔先投票'));
ok('Y8 只守模式', user.includes('cc-h-defonly') && user.includes('Y8 只守模式'));
ok('Y10 設定預設組', user.includes('const PRESETS') && user.includes('cc-h-preset'));
ok('Y11 歷史 CSV', user.includes("rows.push(['hour'"));
ok('Y14 release 腳本', fs.existsSync(path.join(root, 'scripts/release.mjs')));
ok('Y16 mock 頁有 lrow 清單', read('tests/mock.html').includes('atkList') && read('tests/mock.html').includes('lrow'));
ok('Y3 WHY_TEXT 日／韓', user.includes("LANG.startsWith('ja')") && user.includes('ボット疑い'));
ok('Y12 多 Webhook', user.includes('split(/[\\s,;]+/)') && user.includes('Y12 Webhook'));
ok('Y5 成功率條', user.includes('cc-h-ratef') && user.includes('function renderRate'));
ok('Y9 面板分頁', user.includes('cc-h-tab1') && user.includes('cc-h-gA') && user.includes('Y9：面板分頁'));
ok('Y15 popup 即時狀態', read('extension/bridge.js').includes('ccStatus') && read('extension/popup.js').includes('ccStatus'));
ok('Y17 Telegram webhook 格式', user.includes('api\\.telegram\\.org') && user.includes("'&text=' + encodeURIComponent(text)"));
ok('Y18 myName 解析（N8 優先防守）', user.includes('你為網路連線所在的國家') && user.includes("store.get('myName'"));
ok('Y19 只按求助 JOIN（不按 SHARE）', user.includes('div.invite.help button.ijoin') && user.includes("closest('.invite.claimed')"));
ok('Y20 自動回防', user.includes('cc-h-autodefend') && user.includes('Y20 自動回防'));
ok('Y21 螢幕長亮 Wake Lock', user.includes('cc-h-keepawake') && user.includes('wakeLock.request') && user.includes('acquireWake'));
ok('Z1 自動呼叫支援', user.includes('cc-h-callhelp') && user.includes('function callHelpTick'));
ok('Z4 Webhook 事件過濾', user.includes('webhookFilter') && user.includes('kws.some'));
ok('Z5 成功率折線', user.includes('rateHist') && user.includes('polyline'));
ok('Z6 目標切換紀錄', user.includes('switchLog'));
ok('Z9 預設組擴充', user.includes("'只守'") && user.includes("'Frenzy 衝刺'"));
ok('Z10 外星人倒數', user.includes('外星人模式 · 剩餘'));
ok('Z11 Turnstile 提示', user.includes('tsWarned') && user.includes("ui.style.borderColor = '#ff7b72'"));
ok('Z11b Turnstile 期間不重載（防驗證迴圈）', /function checkDisconnect\(\) \{\s*if \(!S\.running\) return;\s*\/\/[^\n]*\n\s*if \(turnstile\(\)\) return;/.test(user));
ok('Z12 上限動態分配', user.includes('Z12：上限動態分配'));
ok('Z13 歷史 168 小時', user.includes('while (hist.length > 168)'));
ok('Z8 pageText 降頻＋DOM 變動失效', (user.includes('now - cachedAt > 2000') || user.includes('now - cachedAt > 3000')) && user.includes('cachedAt = 0'));
ok('Z7 dom-test 有 JOIN/SHARE 測試', fs.readFileSync(path.join(root, 'tests/dom-test.js'), 'utf8').includes('Z7 只按 help JOIN'));
ok('Z14 長按切換只守', user.includes('longPressDefend') && user.includes('Z14 長按'));
ok('Z2 面板文字多語系', user.includes('const I18N') && user.includes('function localizeUi') && user.includes("'Home'"));
ok('Y22 W10 改用 GM_xmlhttpRequest（不受頁面 CSP 限制）', user.includes('@grant        GM_xmlhttpRequest') && user.includes('@connect      raw.githubusercontent.com') && user.includes('typeof GM_xmlhttpRequest') && !/fetch\('https:\/\/raw\.githubusercontent\.com/.test(user));
ok('AG8 AI 代送（擴充）：background cc-ai-http', read('extension/background.js').includes('cc-ai-http') && read('extension/background.js').includes('retry-after'));
ok('AG8 AI 代送（擴充）：bridge postMessage', read('extension/bridge.js').includes('__ccAiHttpReq') && read('extension/bridge.js').includes('data-cc-bridge'));
ok('AG8 AI 代送（擴充）：manifest host_permissions', Array.isArray(manifest.host_permissions) && manifest.host_permissions.includes('https://*/*'));
ok('AG8 AI 代送（桌面）：preload aiHttp + main ipc', read('app/preload.js').includes('aiHttp') && read('app/main.js').includes('cc-ai-http'));
ok('AG8 AI 代送（助手）：aiPost 走 ccApp.aiHttp／data-cc-bridge', user.includes('window.ccApp.aiHttp') && user.includes('data-cc-bridge') && user.includes('__ccAiHttpReq'));
ok('Y13 src/ 合併與 cc-helper.user.js 一致', (function () {
  const d = path.join(root, 'src');
  if (!fs.existsSync(d)) return false;
  const joined = fs.readdirSync(d).filter(f => f.endsWith('.js')).sort().map(f => fs.readFileSync(path.join(d, f), 'utf8')).join('');
  return joined === user;
})());

// 反機器人 / 安全邏輯
ok('delta 只算執行中且有 pending', user.includes('S.running && pending > 0'));
ok('delta 上限 25', user.includes('d <= 25'));
ok('比率 clamp 100', user.includes('Math.min(100, Math.round(S.accepted / S.sent * 100))'));
ok('每小時上限守衛', user.includes('S.hourlyCap) { stop(); setCapUntil') || user.includes('S.hourlyCap) { setCapUntil'));
ok('每日上限守衛', user.includes('S.dailyCap) { stop(); setCapUntil') || user.includes('S.dailyCap) { setCapUntil'));
ok('不偽造 socket 封包（無 emit c）', !/emit\(['"]c['"]/.test(user));

// Y23：桌面應用版（app/）
const appPkg = JSON.parse(read('app/package.json'));
ok('Y23 app 版本與 userscript 一致', appPkg.version === usVer || appPkg.version === usVer + '.0');
ok('Y23 app/cc-helper.user.js 與 userscript 相同', read('app/cc-helper.user.js') === user);
const appMain = read('app/main.js');
ok('Y23 app 主程序注入 cc-helper.user.js', appMain.includes("cc-helper.user.js") && appMain.includes('executeJavaScript'));
ok('Y23 app 有系統匣', appMain.includes('new Tray('));
ok('Y23 app 有防休眠 powerSaveBlocker', appMain.includes('powerSaveBlocker.start'));
ok('Y23 app 關視窗縮到系統匣', appMain.includes("win.on('close'") && appMain.includes('win.hide()'));
ok('Y23 app 有單一實例鎖', appMain.includes('requestSingleInstanceLock'));
ok('Y23 app 開機自啟', appMain.includes('setLoginItemSettings'));
ok('Y23 app 背景不節流', appMain.includes('backgroundThrottling: false'));
ok('Y23 app 遮罩 Electron UA', appMain.includes('setUserAgent'));
ok('Y23 app 打包設定（nsis+portable）', Array.isArray(appPkg.build.win.target) && appPkg.build.win.target.includes('nsis') && appPkg.build.win.target.includes('portable'));
ok('Y23 app icon 存在', fs.existsSync(path.join(root, 'app/icon.png')));
ok('Y23 app 打包腳本存在', fs.existsSync(path.join(root, 'scripts/build-app.mjs')));
ok('Y23 app 版本比較會正規化 semver', appMain.includes('normVer') && appMain.includes('normVer(remote) !== normVer(APP_VER)'));
ok('Y23 app 支援 --hidden 啟動不彈窗', appMain.includes("process.argv.includes('--hidden')"));
// AA 系列
ok('AA1 app 系統匣即時狀態', appMain.includes('pollStatus') && appMain.includes('小時 ') && appMain.includes('setToolTip'));
ok('AA2 app 全域快捷鍵 F4/F8', appMain.includes('globalShortcut.register') && appMain.includes("'F4'") && appMain.includes("'F8'"));
ok('AA3 app 自動更新（electron-updater）', appMain.includes('electron-updater') && appMain.includes('checkForUpdatesAndNotify') && JSON.stringify(appPkg.dependencies || {}).includes('electron-updater'));
ok('AA4 app 選單多語系', appMain.includes('const STR = {') && appMain.includes('app.getLocale()'));
ok('AA5 app 托盤圖示狀態', appMain.includes('tray-run.png') && appMain.includes('tray-stop.png') && appMain.includes('tray-ts.png'));
ok('AA6 app 離線重試頁', appMain.includes('offlinePage') && appMain.includes('data:text/html'));
ok('AA7 app 縮放', appMain.includes('setZoomLevel') && appMain.includes('zoomBy'));
ok('AA8 歷史折線（48 小時＋合計）', user.includes('最近 \' + hist.length + \' 小時合計') && user.includes('slice(-48)'));
ok('AA9 國家白／黑名單', user.includes('function countryAllowed') && user.includes('function filterRows') && user.includes('cc-h-filter'));
ok('AA10 通知格式（Discord embed／ntfy）', user.includes('LV_COLOR') && user.includes('discord(app)?') && user.includes('ntfy'));
ok('AA11 ja／ko 介面補完', user.includes("'主頁': 'ホーム'") && user.includes("'多目標輪替': '複数ターゲット切替'") && user.includes("'多目標輪替': '다중 대상 순환'"));
ok('AA12 反偵測常態分佈', user.includes('function gauss') && user.includes('gauss() * r.width') && user.includes('gauss() * 0.16'));
ok('AA13 各國控制度清單', user.includes('function showNations') && user.includes('cc-h-nations-box'));
ok('AA14 智慧排程', user.includes('function scheduleAllowed') && user.includes('cc-h-smartsched') && user.includes('S.smartSchedule'));
ok('AA15 事件回放', user.includes('cc-h-replay') && user.includes('cc-helper-replay-') && user.includes('S.events'));
// AB 系列
ok('AB1 系統匣開始／停止與只守切換', appMain.includes('function toggleRun') && appMain.includes('function toggleDefend') && appMain.includes("t('toggleRun')"));
ok('AB2 小工具視窗（alwaysOnTop）', appMain.includes('function createWidget') && appMain.includes('alwaysOnTop: true') && appMain.includes('skipTaskbar: true'));
ok('AB3 多設定檔', user.includes('cc-h-profiles') && user.includes('function snapshotSettings') && user.includes('PROFILE_KEYS'));
ok('AB4 每日彙總', user.includes('dailyStats') && user.includes('每日彙總（最近'));
ok('AB5 通知等級接上', user.includes("'你幫助佔領了一個國家！', 'success'") && user.includes("'需要通過 Turnstile 驗證', 'warn'"));
ok('AB6 記住視窗位置大小', appMain.includes('loadBounds') && appMain.includes('saveBounds') && appMain.includes('window.json'));
ok('AB7 統計顯示每日彙總與事件數', user.includes('事件回放保留') && user.includes('S.dailyStats'));
ok('AB8 CSV 含事件回放', user.includes('AB8：CSV 也匯出事件回放'));
// AC 系列
ok('AC1 系統匣設定檔切換', appMain.includes('function buildTrayMenu') && appMain.includes('__ccLoadProfile') && user.includes('window.__ccLoadProfile'));
ok('AC2 小工具視窗位置記憶', appMain.includes('widget.json') && appMain.includes('saveWidgetBounds') && appMain.includes('loadWidgetBounds'));
ok('AC3 小工具雙擊開主視窗（IPC）', appMain.includes('widget-preload.js') && appMain.includes("ipcMain.on('widget:show-main'") && fs.existsSync(path.join(root, 'app/widget-preload.js')));
ok('AC4 緊急停止鉤子', user.includes('window.__ccPanic') && appMain.includes("t('panic')"));
ok('AC5 日誌／診斷附環境資訊', user.includes('function envLine') && user.includes('env: envLine()'));
ok('AC6 多語系 README 同步版本', read('README.en.md').includes('v11.8') && read('README.ja.md').includes('v11.8') && read('README.ko.md').includes('v11.8'));
ok('AC7 app 打包清單含小工具 preload 與托盤圖示', ['widget-preload.js', 'tray-run.png', 'tray-stop.png', 'tray-ts.png'].every(f => appPkg.build.files.includes(f)));
ok('AD1 vibrate／AudioContext 先檢查 userActivation', user.includes('navigator.userActivation') && user.includes('hasBeenActive') && user.includes('if (activated) {'));
ok('AD2 自動加入懸賞任務', user.includes('function bountyTick') && user.includes('cc-h-bounty') && user.includes('加入懸賞'));
ok('AD3 懸賞目標優先（U6／U7）', user.includes('AD3 懸賞目標優先') && user.includes('AD3：懸賞進行中 → 把懸賞國排到最前面'));
ok('AD4 配額列顯示懸賞倒數', user.includes(' · 懸賞 ') && user.includes('bountyLeft()'));
ok('AD5 懸賞紀錄與到期處理', user.includes('S.bountyLog') && user.includes('AD5 懸賞結束'));
ok('AD6 小工具可調大小並記憶', appMain.includes('resizable: true') && appMain.includes("on('resized'") && appMain.includes('width: b.width'));
ok('AD7 每日彙總折線圖', user.includes('function renderDaily') && user.includes('cc-h-dhist'));
ok('AD8 release 支援 --app 同時打包桌面版', read('scripts/release.mjs').includes("args.includes('--app')") && read('scripts/release.mjs').includes('build-app.mjs'));
// AE 系列（閃退防護）
ok('AE1 崩潰日誌（app.log）', appMain.includes('uncaughtException') && appMain.includes('function fileLog') && appMain.includes("'logs'"));
ok('AE2 第二實例提示', appMain.includes('alreadyRunning') && appMain.includes('second-instance'));
ok('AE3 視窗邊界驗證（不在螢幕內就回預設）', appMain.includes('function onAnyDisplay') && appMain.includes('screen.getAllDisplays'));
ok('AE4 app.getLocale 延後到 ready 後', appMain.includes('function detectLocale') && appMain.includes("let LANG = 'en'") && appMain.includes('LANG = detectLocale()'));
ok('AE5 選單可開啟日誌資料夾', appMain.includes("t('openLog')") && appMain.includes('shell.openPath'));
ok('AE6 渲染程序當掉自動重載', appMain.includes('render-process-gone') && appMain.includes('crashReloads'));
// AF 系列（己方佔領國防守）
ok('AF1 X14 用當下讀到的控制度（避免切國殘值）', user.includes('const rh = readHold()') && user.includes('let hNow = S.hold'));
ok('AF2 防守優先（控制度最低先守）', user.includes('cc-h-defendfirst') && user.includes('AF2 防守優先') && user.includes('S.defendFirst'));
ok('AF3 已達門檻就不回防（避免來回切）', user.includes('AF3 本國') && user.includes('defendCutNow') && user.includes('AF3 本國已達門檻'));
ok('AG1 桌面版自動監測腳本', fs.existsSync(path.join(root, 'scripts/monitor-app.mjs')));
ok('AG2 桌面版探針腳本', fs.existsSync(path.join(root, 'scripts/probe-app.mjs')));
ok('AG3 release 遇 CI 已建 release 改 upload --clobber', read('scripts/release.mjs').includes("'release', 'upload'") && read('scripts/release.mjs').includes('--clobber'));
ok('AG5 release 先建 release 再逐一上傳（失敗重試 3 次）', read('scripts/release.mjs').includes('const uploadOne') && read('scripts/release.mjs').includes('i <= 3'));
ok('AG6 打包前清掉 dist-app 舊版本與中間檔', read('scripts/build-app.mjs').includes('🧹 清掉舊版') && read('scripts/build-app.mjs').includes('nsis.7z'));
ok('AF4 U7 不選已達門檻的本國（避免來回切）', user.includes('AF4：排除') && user.includes('rows2'));
ok('AF5 沒有可切目標時等 5 秒再試', user.includes('ok ? 300 : 5000'));
ok('AF6 切國後 2 秒緩衝', user.includes('AF6：剛切國') && user.includes('切換中…'));
ok('AF7 沒有需要防守的國就不切國', user.includes('AF7 沒有需要防守的國'));
ok('AG4 監測含點擊效率統計', fs.readFileSync(path.join(root, 'scripts/monitor-app.mjs'), 'utf8').includes('點擊效率（60 秒滑動視窗）'));
ok('AF8 沒有目標時 60 秒冷卻（不再每 8 秒空轉）', user.includes('function tryGoTarget') && user.includes('S.noTargetUntil') && user.includes('S.noDefendUntil'));
ok('AF9 沒有投票目標時用搜尋清單找敵國', user.includes('function findEnemyTarget') && user.includes('AF9 找到可打的敵國'));
ok('AF10 自適應 Y6 開啟時提示門檻 60%', user.includes('AF10 自適應 Y6 開啟'));
ok('AF11 巡邏防守己方佔領國 <100%', user.includes('function patrolOwned') && user.includes('cc-h-patrol') && user.includes('S.patrolHold'));
ok('AF12 巡邏時等清單出現＋主迴圈讓開', user.includes('S.patrolling = true') && user.includes('if (S.patrolling) { S.timer'));
ok('AF13 巡邏分批開（游標輪流）', user.includes('S.patrolCursor') && user.includes('AF13 巡邏'));
ok('AM1 app 記憶體監控與自動重載', appMain.includes('function memWatch') && appMain.includes('app.getAppMetrics'));
ok('AM2 app 每 30 分鐘清快取', appMain.includes('function clearCaches') && appMain.includes('clearCodeCaches'));
ok('AM3 選單記憶體資訊／重新載入', appMain.includes("t('memInfo')") && appMain.includes("t('memReload')"));
ok('AM4 助手降頻（pageText 3 秒、DOM 觸發 800ms）', user.includes('now - cachedAt > 3000') && user.includes('800 - (Date.now() - last)'));
ok('AG8 release 遇 STATS.md rebase 衝突自動解', read('scripts/release.mjs').includes("'--ours', 'STATS.md'") && read('scripts/release.mjs').includes("'rebase', '--continue'"));
ok('AN1 README 有下載次數 badge 與 STATS 區塊', read('README.md').includes('img.shields.io/github/downloads') && read('README.md').includes('<!-- STATS:START -->'));
ok('AN2 fetch-stats 會更新 README STATS 區塊', read('scripts/fetch-stats.mjs').includes('<!-- STATS:START -->') && read('scripts/fetch-stats.mjs').includes('README.md 下載次數區塊已更新'));
ok('AN3 每日統計 workflow 也提交 README.md', read('.github/workflows/stats.yml').includes('git add STATS.md README.md'));

// 語法檢查
let syntaxOk = true;
try { new Function(user.replace(/^\/\/ ==UserScript==[\s\S]*?\/\/ ==\/UserScript==/, '')); } catch (e) { syntaxOk = false; R.push('SYNTAX ' + e.message); }
ok('userscript 語法可解析', syntaxOk);
try { new Function(read('extension/background.js')); ok('background.js 語法可解析', true); } catch (e) { ok('background.js 語法可解析', false); }

const pass = R.filter(x => x.startsWith('PASS')).length;
const total = R.length;
R.push('---- ' + pass + '/' + total + ' PASS ----');
console.log(R.join('\n'));
process.exit(pass === total ? 0 : 1);

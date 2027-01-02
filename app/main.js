// Claim Country Helper — Electron 桌面版（不需要開瀏覽器）
// 把 cc-helper.user.js 注入內嵌頁面；提供系統匣常駐、即時狀態、全域快捷鍵、防休眠、開機自啟、自動更新。
const {
  app, BrowserWindow, Tray, Menu, nativeImage, shell, dialog,
  powerSaveBlocker, Notification, session, clipboard, globalShortcut, nativeTheme, ipcMain,
} = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const https = require('node:https');

const GAME_URL = 'https://claimcountry.world/';
const REPO = 'js0935/claimcountry-helper';
const RAW_USER = 'https://raw.githubusercontent.com/' + REPO + '/main/cc-helper.user.js';
const RELEASE_PAGE = 'https://github.com/' + REPO + '/releases/latest';
// 用一般 Chrome 的 UA，避免頁面/反作弊把 Electron 當成異常環境
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const helperPath = path.join(__dirname, 'cc-helper.user.js');
const iconPath = path.join(__dirname, 'icon.png');
const pkg = require('./package.json');
const APP_VER = pkg.version;

let win = null;
let tray = null;
let quitting = false;
let psbId = 0;
let keepAwake = true;
let autoStart = false;
let trayHintShown = false;
let trayMenu = null;
let trayIconState = '';
let widgetWin = null;
let widgetOn = false;
let traySig = '';
let status = { run: false, n: 0, acc: 0, hold: null, me: '', ts: 0, tsWarn: false, profiles: [], preset: '' };
let autoUpdater = null;
try { autoUpdater = require('electron-updater').autoUpdater; } catch (e) { autoUpdater = null; }

// ── 單一實例 ──────────────────────────────────────────────
if (!app.requestSingleInstanceLock()) {
  // AE2：已有實例在跑 → 這一個直接退出（看起來像「閃退」，所以寫一行日誌）
  console.log('[app] 已有另一個 Claim Country Helper 在執行，本次啟動結束');
  app.quit();
} else {
  app.on('second-instance', () => {
    showWin();
    try { notify('Claim Country Helper', t('alreadyRunning')); } catch (e) {}
    fileLog('second-instance → 已喚出既有視窗');
  });
}

app.setAppUserModelId('com.js0935.claimcountryhelper');
// Windows：避免視窗被遮住時被系統節流（背景仍照常跑）
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');

// ── 多語系（AA4）────────────────────────────────────────
// AE4：app.getLocale() 依文件只能等 ready 之後呼叫，先給預設值，whenReady 再更新
let LANG = 'en';
function detectLocale() {
  try {
    const l = String(app.getLocale() || 'zh').toLowerCase();
    if (l.startsWith('zh')) return 'zh';
    if (l.startsWith('ja')) return 'ja';
    if (l.startsWith('ko')) return 'ko';
    return 'en';
  } catch (e) { return 'en'; }
}
const STR = {
  zh: {
    file: '檔案', reload: '重新載入', reloadHard: '強制重新載入', hideTray: '縮小到系統匣', quit: '結束',
    toggleRun: '開始／停止（F4）', toggleDefend: '只守切換（F8）', widget: '小工具視窗',
    profiles: '設定檔', panic: '緊急停止（停止＋關閉自動開始＋只守）',
    alreadyRunning: '程式已在執行中，已為你顯示視窗', openLog: '開啟日誌資料夾',
    memInfo: '記憶體資訊', memReload: '重新載入頁面（釋放記憶體）',
    settings: '設定', autoStart: '開機自動啟動', keepAwake: '保持螢幕長亮（防休眠）', zoomIn: '放大', zoomOut: '縮小', zoomReset: '重設縮放',
    copyUrl: '複製說明頁網址',
    help: '說明', checkUpdate: '檢查更新…', openRepo: '開啟專案網頁', about: '關於', aboutTitle: '關於',
    show: '顯示視窗', statusLabel: '狀態', statusRunning: '執行中', statusStopped: '已停止',
    trayHint: '視窗已縮到系統匣，助手仍在背景執行。要結束請從系統匣圖示選「結束」。',
    newVer: '有新版本', nowVer: '目前', latest: '已是最新版', updateFail: '檢查更新失敗',
    openDownload: '開啟下載頁', later: '稍後',
    detail: '桌面應用版（Electron）\n遊戲頁：' + GAME_URL + '\n助手腳本：cc-helper.user.js（與 Tampermonkey／Chrome 擴充同一份）\n授權：MIT',
    offlineTitle: '無法連線到遊戲', offlineBody: '請確認網路連線，稍後會自動重試。', retry: '立即重試',
    updated: '已下載更新，重新啟動後生效', updateReady: '更新已下載',
  },
  en: {
    file: 'File', reload: 'Reload', reloadHard: 'Force reload', hideTray: 'Minimize to tray', quit: 'Quit',
    toggleRun: 'Start / Stop (F4)', toggleDefend: 'Toggle defend-only (F8)', widget: 'Mini widget',
    profiles: 'Profiles', panic: 'Emergency stop (stop + disable auto-run + defend only)',
    alreadyRunning: 'Already running — window restored', openLog: 'Open log folder',
    memInfo: 'Memory usage', memReload: 'Reload page (free memory)',
    settings: 'Settings', autoStart: 'Start with Windows', keepAwake: 'Keep screen awake', zoomIn: 'Zoom in', zoomOut: 'Zoom out', zoomReset: 'Reset zoom',
    copyUrl: 'Copy download page URL',
    help: 'Help', checkUpdate: 'Check for updates…', openRepo: 'Open project page', about: 'About', aboutTitle: 'About',
    show: 'Show window', statusLabel: 'Status', statusRunning: 'Running', statusStopped: 'Stopped',
    trayHint: 'Minimized to tray — the helper keeps running. Choose Quit from the tray menu to exit.',
    newVer: 'New version', nowVer: 'current', latest: 'You are on the latest version', updateFail: 'Update check failed',
    openDownload: 'Open download page', later: 'Later',
    detail: 'Desktop app (Electron)\nGame: ' + GAME_URL + '\nHelper script: cc-helper.user.js (same file as userscript / Chrome extension)\nLicense: MIT',
    offlineTitle: 'Cannot reach the game', offlineBody: 'Check your connection. Retrying automatically.', retry: 'Retry now',
    updated: 'Update downloaded — restart to apply', updateReady: 'Update ready',
  },
  ja: {
    file: 'ファイル', reload: '再読み込み', reloadHard: '強制再読み込み', hideTray: 'トレイに最小化', quit: '終了',
    toggleRun: '開始／停止 (F4)', toggleDefend: '防御のみ切替 (F8)', widget: 'ミニウィジェット',
    profiles: 'プロファイル', panic: '緊急停止（停止＋自動開始オフ＋防御のみ）',
    alreadyRunning: 'すでに実行中です。ウィンドウを表示しました', openLog: 'ログフォルダーを開く',
    memInfo: 'メモリ使用量', memReload: 'ページを再読み込み（メモリ解放）',
    settings: '設定', autoStart: 'Windows 起動時に開始', keepAwake: '画面を常時点灯', zoomIn: '拡大', zoomOut: '縮小', zoomReset: 'ズームをリセット',
    copyUrl: 'ダウンロードページの URL をコピー',
    help: 'ヘルプ', checkUpdate: '更新を確認…', openRepo: 'プロジェクトページを開く', about: 'このアプリについて', aboutTitle: 'このアプリについて',
    show: 'ウィンドウを表示', statusLabel: '状態', statusRunning: '実行中', statusStopped: '停止',
    trayHint: 'トレイに最小化しました。ヘルパーはバックグラウンドで動作中です。終了はトレイメニューから。',
    newVer: '新しいバージョン', nowVer: '現在', latest: '最新版です', updateFail: '更新の確認に失敗しました',
    openDownload: 'ダウンロードページを開く', later: '後で',
    detail: 'デスクトップ版（Electron）\nゲーム：' + GAME_URL + '\nヘルパー：cc-helper.user.js（ユーザースクリプト／拡張機能と同じ）\nライセンス：MIT',
    offlineTitle: 'ゲームに接続できません', offlineBody: 'ネットワークを確認してください。自動的に再試行します。', retry: '今すぐ再試行',
    updated: '更新をダウンロードしました。再起動で適用されます', updateReady: '更新の準備完了',
  },
  ko: {
    file: '파일', reload: '새로고침', reloadHard: '강제 새로고침', hideTray: '트레이로 최소화', quit: '종료',
    toggleRun: '시작／정지 (F4)', toggleDefend: '방어만 전환 (F8)', widget: '미니 위젯',
    profiles: '프로필', panic: '긴급 정지 (정지 + 자동 시작 끄기 + 방어만)',
    alreadyRunning: '이미 실행 중입니다. 창을 복원했습니다', openLog: '로그 폴더 열기',
    memInfo: '메모리 사용량', memReload: '페이지 새로고침 (메모리 해제)',
    settings: '설정', autoStart: 'Windows 시작 시 실행', keepAwake: '화면 항상 켜기', zoomIn: '확대', zoomOut: '축소', zoomReset: '배율 초기화',
    copyUrl: '다운로드 페이지 URL 복사',
    help: '도움말', checkUpdate: '업데이트 확인…', openRepo: '프로젝트 페이지 열기', about: '정보', aboutTitle: '정보',
    show: '창 보이기', statusLabel: '상태', statusRunning: '실행 중', statusStopped: '중지됨',
    trayHint: '트레이로 최소화했습니다. 도우미는 백그라운드에서 계속 실행됩니다. 종료는 트레이 메뉴에서.',
    newVer: '새 버전', nowVer: '현재', latest: '최신 버전입니다', updateFail: '업데이트 확인 실패',
    openDownload: '다운로드 페이지 열기', later: '나중에',
    detail: '데스크톱 앱(Electron)\n게임: ' + GAME_URL + '\n도우미: cc-helper.user.js (유저스크립트/확장과 동일)\n라이선스: MIT',
    offlineTitle: '게임에 연결할 수 없습니다', offlineBody: '네트워크를 확인하세요. 자동으로 다시 시도합니다.', retry: '지금 다시 시도',
    updated: '업데이트를 받았습니다. 재시작하면 적용됩니다', updateReady: '업데이트 준비됨',
  },
};
const t = k => (STR[LANG] && STR[LANG][k]) || STR.en[k] || k;

// ── 工具 ────────────────────────────────────────────────
function log(...a) { try { console.log('[app]', ...a); } catch (e) {} }

// AE1：崩潰／異常都寫檔（userData/logs/app.log），方便查「閃退」
function logDir() { try { return path.join(app.getPath('userData'), 'logs'); } catch (e) { return ''; } }
function fileLog(...a) {
  try {
    const d = logDir(); if (!d) return;
    fs.mkdirSync(d, { recursive: true });
    fs.appendFileSync(path.join(d, 'app.log'), new Date().toISOString() + ' ' + a.map(x => (x && x.stack) ? x.stack : (typeof x === 'string' ? x : JSON.stringify(x))).join(' ') + '\n', 'utf8');
  } catch (e) {}
}

process.on('uncaughtException', err => {
  fileLog('uncaughtException', err);
  log('uncaughtException', err && err.stack || err);
  try { dialog.showErrorBox('Claim Country Helper', String(err && err.message || err)); } catch (e) {}
});
process.on('unhandledRejection', err => {
  fileLog('unhandledRejection', err);
  log('unhandledRejection', err && err.stack || err);
});

function getJsonText(url, timeout = 15000) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': UA, 'Cache-Control': 'no-cache' } }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(getJsonText(res.headers.location, timeout));
      }
      if (res.statusCode !== 200) { res.resume(); return reject(new Error('HTTP ' + res.statusCode)); }
      let s = '';
      res.setEncoding('utf8');
      res.on('data', d => { s += d; });
      res.on('end', () => resolve(s));
    });
    req.setTimeout(timeout, () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

function notify(title, body) {
  try {
    if (!Notification.isSupported()) return;
    new Notification({ title, body }).show();
  } catch (e) {}
}

function evalInPage(code) {
  try {
    if (!win || win.isDestroyed()) return Promise.resolve(null);
    return win.webContents.executeJavaScript(code).catch(() => null);
  } catch (e) { return Promise.resolve(null); }
}

// ── 注入助手腳本 ──────────────────────────────────────────
let helperCode = '';
function loadHelper() {
  try {
    helperCode = fs.readFileSync(helperPath, 'utf8');
  } catch (e) {
    log('讀不到 cc-helper.user.js：', e.message);
    helperCode = '';
  }
}

function injectHelper(wc) {
  if (!helperCode) return;
  // 頁面 CSP 不允許連外，但 executeJavaScript 不受 connect-src 影響；GM_xmlhttpRequest 不存在時 W10 會自動略過
  wc.executeJavaScript(helperCode + '\n;void 0;').catch(err => log('inject 失敗：', err && err.message));
}

// ── 離線／載入失敗重試頁（AA6）───────────────────────────
function offlinePage(code, desc) {
  const html = '<!doctype html><meta charset="utf-8"><title>' + t('offlineTitle') + '</title>' +
    '<style>body{margin:0;height:100vh;display:flex;align-items:center;justify-content:center;background:#0d1117;color:#c9d1d9;font:14px/1.6 system-ui,"Microsoft JhengHei",sans-serif;text-align:center}' +
    'button{margin-top:16px;padding:8px 18px;border:0;border-radius:6px;background:#2d6cdf;color:#fff;font-size:14px;cursor:pointer}small{color:#8b949e}</style>' +
    '<div><div style="font-size:34px">📡</div><h2>' + t('offlineTitle') + '</h2><p>' + t('offlineBody') + '</p>' +
    '<p><small>HTTP ' + String(code) + ' ' + String(desc || '').replace(/[<>&]/g, '') + '</small></p>' +
    '<button onclick="location.href=\'' + GAME_URL + '\'">' + t('retry') + '</button></div>' +
    '<script>setTimeout(()=>{location.href=\'' + GAME_URL + '\'},10000)</script>';
  return 'data:text/html;charset=utf-8,' + encodeURIComponent(html);
}

// ── 視窗 ────────────────────────────────────────────────
function createWindow() {
  const saved = loadBounds();
  win = new BrowserWindow({
    width: (saved && saved.width) || 1180,
    height: (saved && saved.height) || 860,
    x: saved ? saved.x : undefined,
    y: saved ? saved.y : undefined,
    minWidth: 380,
    minHeight: 480,
    title: 'Claim Country Helper v' + APP_VER,
    icon: iconPath,
    backgroundColor: '#0d1117',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
      partition: 'persist:ccapp',
      spellcheck: false,
    },
  });

  win.once('ready-to-show', () => { if (!process.argv.includes('--hidden')) win.show(); });
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('dom-ready', () => {
    if (win.webContents.getURL().startsWith('data:')) return;   // 重試頁不用注入
    injectHelper(win.webContents);
  });
  win.webContents.on('did-navigate', () => {
    if (win.webContents.getURL().startsWith('data:')) return;
    injectHelper(win.webContents);
  });
  win.webContents.on('did-fail-load', (e, code, desc, url, isMainFrame) => {
    if (!isMainFrame || code === -3) return;
    log('載入失敗', code, desc, url);
    win.loadURL(offlinePage(code, desc)).catch(() => {});
  });

  // AE6：渲染程序當掉 → 自動重新載入（1 分鐘最多 3 次）
  let crashReloads = [];
  win.webContents.on('render-process-gone', (ev, details) => {
    fileLog('render-process-gone', details);
    log('render-process-gone', details && details.reason);
    try {
      if (details && details.reason === 'clean-exit') return;
      const now = Date.now();
      crashReloads = crashReloads.filter(t => now - t < 60000);
      crashReloads.push(now);
      if (crashReloads.length <= 3) setTimeout(() => { try { win.reload(); } catch (e) {} }, 800);
      else notify('Claim Country Helper', '頁面多次當掉，請按 F5 重新載入');
    } catch (e) {}
  });

  win.on('resize', saveBounds);
  win.on('move', saveBounds);
  win.on('close', e => {
    if (quitting) return;
    e.preventDefault();
    saveBounds();
    win.hide();
    if (!trayHintShown) {
      trayHintShown = true;
      notify('Claim Country Helper', t('trayHint'));
    }
  });

  win.loadURL(GAME_URL);

  // 煙霧測試（CC_SMOKE=1）：確認頁面載入後助手真的有注入
  if (process.env.CC_SMOKE) {
    win.webContents.once('did-finish-load', () => {
      setTimeout(async () => {
        try {
          const r = await win.webContents.executeJavaScript(
            'JSON.stringify({on: !!window.__CC_HELPER_ON, ui: !!document.getElementById("cc-helper-ui"), title: document.title, url: location.href})'
          );
          console.log('[smoke] ' + r);
        } catch (e) { console.log('[smoke] 失敗：' + (e && e.message)); }
        quitting = true;
        app.quit();
      }, Number(process.env.CC_SMOKE) || 8000);
    });
  }
  return win;
}

function showWin() {
  if (!win) { createWindow(); return; }
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

// ── 防休眠 ───────────────────────────────────────────────
function applyPower() {
  try {
    if (keepAwake) {
      if (!psbId) psbId = powerSaveBlocker.start('prevent-display-sleep');
    } else if (psbId) {
      powerSaveBlocker.stop(psbId);
      psbId = 0;
    }
  } catch (e) {}
}

// ── 開機自啟 ─────────────────────────────────────────────
function applyAutoStart() {
  try {
    app.setLoginItemSettings({
      openAtLogin: autoStart,
      path: process.execPath,
      args: app.isPackaged ? ['--hidden'] : [path.resolve(__dirname)],
    });
  } catch (e) {}
}

// ── 縮放（AA7）───────────────────────────────────────────
function zoomBy(d) {
  try {
    if (!win) return;
    const cur = win.webContents.getZoomLevel();
    const next = d === 0 ? 0 : Math.max(-3, Math.min(3, +(cur + d).toFixed(2)));
    win.webContents.setZoomLevel(next);
  } catch (e) {}
}

// ── 選單（AA4 多語系、AA7 縮放）─────────────────────────
function buildMenu() {
  const template = [
    {
      label: t('file'),
      submenu: [
        { label: t('reload'), accelerator: 'F5', click: () => win && win.reload() },
        { label: t('reloadHard'), accelerator: 'CmdOrCtrl+F5', click: () => win && win.webContents.reloadIgnoringCache() },
        { type: 'separator' },
        { label: t('hideTray'), accelerator: 'CmdOrCtrl+W', click: () => win && win.hide() },
        { label: t('quit'), accelerator: 'CmdOrCtrl+Q', click: () => { quitting = true; app.quit(); } },
      ],
    },
    {
      label: t('settings'),
      submenu: [
        { label: t('autoStart'), type: 'checkbox', checked: autoStart, click: m => { autoStart = m.checked; applyAutoStart(); } },
        { label: t('widget'), type: 'checkbox', checked: widgetOn, click: () => toggleWidget() },
        { label: t('keepAwake'), type: 'checkbox', checked: keepAwake, click: m => { keepAwake = m.checked; applyPower(); } },
        { type: 'separator' },
        { label: t('zoomIn'), accelerator: 'CmdOrCtrl+=', click: () => zoomBy(0.5) },
        { label: t('zoomOut'), accelerator: 'CmdOrCtrl+-', click: () => zoomBy(-0.5) },
        { label: t('zoomReset'), accelerator: 'CmdOrCtrl+0', click: () => zoomBy(0) },
        { type: 'separator' },
        { label: t('copyUrl'), click: () => clipboard.writeText(RELEASE_PAGE) },
      ],
    },
    {
      label: t('help'),
      submenu: [
        { label: t('checkUpdate'), click: () => checkUpdate(true) },
        { label: t('openLog'), click: () => { const d = logDir(); if (d) shell.openPath(d); } },
        { type: 'separator' },
        { label: t('memReload'), click: () => { if (win && !win.isDestroyed()) win.webContents.reload(); } },
        { label: t('memInfo'), click: () => {
          const { total, rows } = memStats();
          const detail = rows.map(r => r.type + '  ' + r.mb + ' MB  (pid ' + r.pid + ')').join('\n');
          dialog.showMessageBox(win, { type: 'info', title: t('memInfo'), message: '合計 ' + total + ' MB', detail: detail || '—' });
        } },
        { label: t('openRepo'), click: () => shell.openExternal('https://github.com/' + REPO) },
        { label: t('about'), click: () => dialog.showMessageBox(win, {
          type: 'info',
          title: t('aboutTitle'),
          message: 'Claim Country Helper v' + APP_VER,
          detail: t('detail'),
        }) },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// ── 系統匣（AA1 即時狀態、AA5 圖示變色）─────────────────
function trayImage(state) {
  const map = { run: 'tray-run.png', stop: 'tray-stop.png', ts: 'tray-ts.png' };
  const f = path.join(__dirname, map[state] || map.stop);
  try {
    const img = nativeImage.createFromPath(f);
    if (!img.isEmpty()) return img.resize({ width: 16, height: 16 });
  } catch (e) {}
  try {
    const img = nativeImage.createFromPath(iconPath);
    if (!img.isEmpty()) return img.resize({ width: 16, height: 16 });
  } catch (e) {}
  return nativeImage.createEmpty();
}

function statusText() {
  const s = status;
  const bits = [s.run ? t('statusRunning') : t('statusStopped')];
  bits.push('小時 ' + s.n + '/150');
  if (typeof s.hold === 'number') bits.push('控制度 ' + s.hold + '%');
  if (s.me) bits.push(s.me);
  if (s.bounty) bits.push('懸賞 ' + s.bounty);
  return bits.join(' · ');
}

function updateTray() {
  if (!tray) return;
  const state = status.tsWarn ? 'ts' : (status.run ? 'run' : 'stop');
  if (state !== trayIconState) {
    trayIconState = state;
    try { tray.setImage(trayImage(state)); } catch (e) {}
  }
  try { tray.setToolTip('Claim Country Helper v' + APP_VER + '\n' + statusText()); } catch (e) {}
  // AC1：設定檔清單或目前預設組變動 → 重建系統匣選單
  const sig = JSON.stringify([status.profiles || [], status.preset || '']);
  if (sig !== traySig) {
    traySig = sig;
    try {
      trayMenu = buildTrayMenu();
      tray.setContextMenu(trayMenu);
    } catch (e) {}
  }
  if (trayMenu && trayMenu.items[0]) {
    try { trayMenu.items[0].label = t('statusLabel') + '：' + statusText(); } catch (e) {}
  }
}

function buildTrayMenu() {
  const profs = status.profiles || [];
  const submenu = profs.length
    ? profs.map(n => ({
      label: (n === status.preset ? '✓ ' : '') + n,
      click: () => {
        evalInPage('(()=>{try{return window.__ccLoadProfile(' + JSON.stringify(n) + ')?\"ok\":\"no\"}catch(e){return \"err\"}})()')
          .then(r => { log('AC1 載入設定檔', n, '→', r); setTimeout(pollStatus, 600); });
      },
    }))
    : [{ label: '—', enabled: false }];
  return Menu.buildFromTemplate([
    { label: t('statusLabel') + '：—', enabled: false },
    { type: 'separator' },
    { label: t('show'), click: () => showWin() },
    { label: t('toggleRun'), click: () => toggleRun() },
    { label: t('toggleDefend'), click: () => toggleDefend() },
    { label: t('reload'), click: () => win && win.reload() },
    { type: 'separator' },
    { label: t('profiles') + '（' + (status.preset || '—') + '）', submenu },
    { label: t('widget'), type: 'checkbox', checked: widgetOn, click: () => toggleWidget() },
    { label: t('autoStart'), type: 'checkbox', checked: autoStart, click: m => { autoStart = m.checked; applyAutoStart(); } },
    { label: t('keepAwake'), type: 'checkbox', checked: keepAwake, click: m => { keepAwake = m.checked; applyPower(); } },
    { type: 'separator' },
    { label: t('panic'), click: () => {
      evalInPage('(()=>{try{window.__ccPanic();return \"ok\"}catch(e){return \"err\"}})()').then(r => {
        log('AC4 緊急停止 →', r);
        notify('Claim Country Helper', t('panic'));
        setTimeout(pollStatus, 600);
      });
    } },
    { label: t('checkUpdate'), click: () => checkUpdate(true) },
    { label: t('quit'), click: () => { quitting = true; app.quit(); } },
  ]);
}

function buildTray() {
  const img = trayImage('stop');
  if (!img || img.isEmpty()) { fileLog('系統匣圖示為空，略過建立'); return; }
  tray = new Tray(img);
  trayIconState = 'stop';
  trayMenu = buildTrayMenu();
  tray.setContextMenu(trayMenu);
  tray.setToolTip('Claim Country Helper v' + APP_VER);
  tray.on('click', () => {
    if (win && win.isVisible()) win.hide(); else showWin();
  });
  tray.on('double-click', () => showWin());
}

// ── 狀態輪詢（AA1）：讀頁面 localStorage ────────────────
let statusTimer = null;
async function pollStatus() {
  try {
    const raw = await evalInPage(
      '(()=>{try{' +
      'const g=k=>{try{return JSON.parse(localStorage.getItem("c c h:"+k))}catch(e){return null}};' +
      'const h=g("hourly")||{};const st=g("stats")||{};' +
      'return JSON.stringify({run:localStorage.getItem("c c h:wasRunning")==="true",n:h.n||0,acc:st.accepted||0,hold:g("hold"),me:g("myName")||"",tsWarn:localStorage.getItem("c c h:tsWarn")==="true",profiles:Object.keys(g("profiles")||{}),preset:g("preset")||"",bounty:(function(){const b=g("bounty");return (b&&b.until&&b.until>Date.now())?(b.name||"?"):""})()})' +
      '}catch(e){return ""}})()'
    );
    if (raw) {
      const s = JSON.parse(raw);
      status = { ...s, hold: typeof s.hold === 'number' ? s.hold : null, ts: Date.now() };
      updateTray();
      updateWidget();
    }
  } catch (e) {}
}

// ── 全域快捷鍵（AA2）────────────────────────────────────
function registerShortcuts() {
  try {
    globalShortcut.unregisterAll();
    // F4：開始／停止（等同按面板上的開始按鈕）
    const ok1 = globalShortcut.register('F4', () => toggleRun());
    // F8：切換「只守不打目標」
    const ok2 = globalShortcut.register('F8', () => toggleDefend());
    log('全域快捷鍵 F4=' + ok1 + ' F8=' + ok2);
  } catch (e) { log('註冊快捷鍵失敗', e.message); }
}

// ── AB1 開始／停止／只守（系統匣與全域快捷鍵共用）────────
function toggleRun() {
  evalInPage('(()=>{const b=document.getElementById("cc-h-go"); if(b){b.click(); return "ok"} return "no"})()').then(r => log('開始/停止 →', r));
  setTimeout(pollStatus, 800);
}
function toggleDefend() {
  evalInPage('(()=>{const c=document.getElementById("cc-h-defonly"); if(c){c.click(); return "ok"} return "no"})()').then(r => log('只守切換 →', r));
}

// ── AB2 小工具視窗（常駐顯示狀態）───────────────────────
const WIDGET_HTML = '<!doctype html><meta charset="utf-8">' +
  '<style>html,body{margin:0;height:100%;background:rgba(14,16,22,.92);color:#e8e8e8;font:12px/1.4 system-ui,"Microsoft JhengHei",sans-serif;overflow:hidden}' +
  '#w{height:100%;display:flex;align-items:center;justify-content:center;text-align:center;padding:6px;box-sizing:border-box;white-space:pre-line}' +
  'body{-webkit-app-region:drag}</style>' +
  '<div id="w">Claim Country Helper</div>' +
  '<script>document.addEventListener("dblclick",()=>{try{window.ccWidget.showMain()}catch(e){}});' +
  'document.addEventListener("contextmenu",e=>{e.preventDefault();try{window.ccWidget.toggleRun()}catch(e){}});' +
  'document.addEventListener("auxclick",e=>{if(e.button===2)return;});</script>';

function widgetText() {
  const s = status;
  const line1 = (s.run ? '▶ ' + t('statusRunning') : '■ ' + t('statusStopped')) + (s.me ? ' · ' + s.me : '');
  const line2 = '小時 ' + s.n + '/150' + (typeof s.hold === 'number' ? ' · 控制度 ' + s.hold + '%' : '');
  const line3 = s.bounty ? '懸賞 ' + s.bounty : '';
  return line1 + '\n' + line2 + (line3 ? '\n' + line3 : '');
}

function updateWidget() {
  if (!widgetWin || widgetWin.isDestroyed()) return;
  const js = 'document.getElementById("w").textContent=' + JSON.stringify(widgetText()) + ';void 0;';
  widgetWin.webContents.executeJavaScript(js).catch(() => {});
}

function createWidget() {
  if (widgetWin && !widgetWin.isDestroyed()) return widgetWin;
  const wb = loadWidgetBounds();
  widgetWin = new BrowserWindow({
    width: (wb && wb.width) || 230,
    height: (wb && wb.height) || 72,
    x: wb ? wb.x : undefined,
    y: wb ? wb.y : undefined,
    frame: false,
    resizable: true,
    minWidth: 180,
    minHeight: 56,
    alwaysOnTop: true,
    skipTaskbar: true,
    focusable: true,
    backgroundColor: '#0e1016',
    webPreferences: { sandbox: true, preload: path.join(__dirname, 'widget-preload.js'), contextIsolation: true },
  });
  widgetWin.setAlwaysOnTop(true, 'floating');
  widgetWin.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(WIDGET_HTML));
  widgetWin.webContents.once('did-finish-load', () => updateWidget());
  widgetWin.on('moved', saveWidgetBounds);
  widgetWin.on('resized', saveWidgetBounds);
  widgetWin.on('closed', () => { widgetWin = null; widgetOn = false; });
  return widgetWin;
}

// ── AC2 小工具視窗位置記憶（AD6：含大小）───────────────
function widgetBoundsFile() { return path.join(app.getPath('userData'), 'widget.json'); }
function loadWidgetBounds() {
  try {
    const b = JSON.parse(fs.readFileSync(widgetBoundsFile(), 'utf8'));
    if (b && typeof b.x === 'number' && typeof b.y === 'number') return b;
  } catch (e) {}
  return null;
}
function saveWidgetBounds() {
  try {
    if (!widgetWin || widgetWin.isDestroyed()) return;
    const b = widgetWin.getBounds();
    fs.writeFileSync(widgetBoundsFile(), JSON.stringify({ x: b.x, y: b.y, width: b.width, height: b.height }), 'utf8');
  } catch (e) {}
}

function toggleWidget() {
  widgetOn = !widgetOn;
  if (widgetOn) { createWidget(); updateWidget(); }
  else if (widgetWin && !widgetWin.isDestroyed()) { widgetWin.close(); widgetWin = null; }
  buildTray();
}

// ── AB6 記住視窗位置與大小（AE3：驗證是否還在螢幕內）─────
function boundsFile() { return path.join(app.getPath('userData'), 'window.json'); }
function onAnyDisplay(b) {
  try {
    const { screen } = require('electron');
    return screen.getAllDisplays().some(d => {
      const a = d.workArea;
      return b.x + 120 > a.x && b.x < a.x + a.width - 60 && b.y + 80 > a.y && b.y < a.y + a.height - 40;
    });
  } catch (e) { return true; }
}
function loadBounds() {
  try {
    const b = JSON.parse(fs.readFileSync(boundsFile(), 'utf8'));
    if (b && typeof b.width === 'number' && b.width >= 380 && typeof b.height === 'number' && b.height >= 480) {
      if (typeof b.x === 'number' && typeof b.y === 'number' && !onAnyDisplay(b)) {
        fileLog('window.json 位置不在任何螢幕內，改用預設位置', b);
        delete b.x; delete b.y;
      }
      return b;
    }
  } catch (e) {}
  return null;
}
function saveBounds() {
  try {
    if (!win || win.isDestroyed() || win.isMinimized()) return;
    const b = win.getBounds();
    fs.writeFileSync(boundsFile(), JSON.stringify(b), 'utf8');
  } catch (e) {}
}

// ── AM1：記憶體監控與回收 ──────────────────────────────
function memStats() {
  try {
    const ms = app.getAppMetrics() || [];
    let total = 0;
    const rows = ms.map(m => {
      const mb = Math.round((m.memory && (m.memory.privateBytes || m.memory.workingSetSize) || 0) / 1024);
      total += mb;
      return { type: m.type, pid: m.pid, mb };
    }).sort((a, b) => b.mb - a.mb);
    return { total, rows };
  } catch (e) { return { total: 0, rows: [] }; }
}

let lastMemLog = 0;
function memWatch() {
  try {
    const { total, rows } = memStats();
    if (Date.now() - lastMemLog > 600000) {
      lastMemLog = Date.now();
      fileLog('mem total=' + total + 'MB', JSON.stringify(rows.slice(0, 5)));
    }
    // 超過門檻就重新載入頁面（遊戲會自動重連；比放著讓它漲好）
    if (total > 1400 && win && !win.isDestroyed()) {
      fileLog('記憶體過高 ' + total + 'MB → 重新載入頁面');
      log('記憶體過高 ' + total + 'MB → 重新載入');
      win.webContents.reload();
    }
  } catch (e) {}
}

// ── AM2：每 30 分鐘清快取（減少 GPU／磁碟快取累積）──────
let cacheTimer = null;
function clearCaches() {
  try {
    if (win && !win.isDestroyed()) {
      const ses = win.webContents.session;
      if (ses && ses.clearCache) ses.clearCache().catch(() => {});
      if (ses && ses.clearCodeCaches) ses.clearCodeCaches({}).catch(() => {});
      fileLog('已清除 HTTP 快取');
    }
  } catch (e) {}
}

// ── 更新檢查（AA3 自動更新 + 手動檢查）──────────────────
let updateBusy = false;
// 應用版版本是 semver（11.3.0），userscript 是 11.3 → 比較前先正規化
const normVer = v => String(v || '').replace(/\.0+$/, '');
function initAutoUpdater() {
  if (!autoUpdater || !app.isPackaged) return;
  try {
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.on('update-downloaded', () => {
      notify('Claim Country Helper', t('updated'));
      dialog.showMessageBox(win, {
        type: 'info', buttons: [t('later'), t('quit')], defaultId: 1, cancelId: 0,
        message: t('updateReady'), detail: t('updated'),
      }).then(r => { if (r.response === 1) { quitting = true; autoUpdater.quitAndInstall(); } }).catch(() => {});
    });
    autoUpdater.on('error', e => log('autoUpdater 錯誤', e && e.message));
    autoUpdater.checkForUpdatesAndNotify().catch(e => log('autoUpdater 檢查失敗', e && e.message));
  } catch (e) { log('autoUpdater 初始化失敗', e.message); }
}

async function checkUpdate(manual) {
  if (updateBusy) return;
  updateBusy = true;
  try {
    const txt = await getJsonText(RAW_USER);
    const m = txt.match(/\/\/ @version\s+([\d.]+)/);
    const remote = m ? m[1] : '';
    if (remote && normVer(remote) !== normVer(APP_VER)) {
      if (manual) {
        const r = await dialog.showMessageBox(win, {
          type: 'info',
          buttons: [t('openDownload'), t('later')],
          defaultId: 0,
          cancelId: 1,
          message: t('newVer') + ' v' + remote + '（' + t('nowVer') + ' v' + APP_VER + '）',
          detail: RELEASE_PAGE,
        });
        if (r.response === 0) shell.openExternal(RELEASE_PAGE);
      } else {
        notify('Claim Country Helper', t('newVer') + ' v' + remote + '（' + t('nowVer') + ' v' + APP_VER + '）');
      }
      if (autoUpdater && app.isPackaged) {
        try { await autoUpdater.checkForUpdates(); } catch (e) {}
      }
    } else if (manual) {
      dialog.showMessageBox(win, { type: 'info', message: t('latest') + ' v' + APP_VER });
    }
  } catch (e) {
    if (manual) dialog.showMessageBox(win, { type: 'warning', message: t('updateFail'), detail: String(e && e.message || e) });
  } finally {
    updateBusy = false;
  }
}

// ── 啟動 ────────────────────────────────────────────────
app.whenReady().then(() => {
  LANG = detectLocale();
  fileLog('start v' + APP_VER, process.platform, process.arch, process.argv.slice(1).join(' '));
  loadHelper();
  try { session.defaultSession.setUserAgent(UA); } catch (e) {}
  try {
    // 通知權限直接給（助手會用 Notification 提示事件）
    session.defaultSession.setPermissionRequestHandler((wc, permission, cb) => cb(permission === 'notifications' || permission === 'media' || permission === 'clipboard-read'));
  } catch (e) {}
  try { nativeTheme.themeSource = 'dark'; } catch (e) {}

  autoStart = false;
  try { autoStart = !!app.getLoginItemSettings().openAtLogin; } catch (e) {}

  buildMenu();
  buildTray();
  createWindow();
  applyPower();
  registerShortcuts();
  initAutoUpdater();
  // AI 顧問代送（AG8）：頁面 CSP connect-src 擋掉 fetch，且頁面沒有 GM_xmlhttpRequest → 由主程序代送
  try {
    ipcMain.handle('cc-ai-http', async (_ev, opts) => {
      try {
        const url = String((opts && opts.url) || '');
        if (!/^https?:\/\//i.test(url)) return { error: 'bad url' };
        const ctl = new AbortController();
        const ms = Math.min(60000, Math.max(5000, Number(opts && opts.timeout) || 30000));
        const timer = setTimeout(() => { try { ctl.abort(); } catch (e) {} }, ms);
        try {
          const r = await fetch(url, { method: String((opts && opts.method) || 'POST'), headers: (opts && opts.headers) || {}, body: opts && opts.body, signal: ctl.signal });
          const text = await r.text();
          const ra = r.headers.get('retry-after');
          return { status: r.status, text, retryAfter: ra || undefined };
        } finally { clearTimeout(timer); }
      } catch (e) { return { error: e && e.message ? e.message : String(e) }; }
    });
  } catch (e) {}
  // AC3：小工具視窗 IPC
  try {
    ipcMain.on('widget:show-main', () => showWin());
    ipcMain.on('widget:toggle-run', () => toggleRun());
    ipcMain.on('widget:hide', () => { if (widgetWin && !widgetWin.isDestroyed()) widgetWin.close(); });
  } catch (e) {}
  statusTimer = setInterval(pollStatus, 5000);
  // AM1／AM2：記憶體監控（每 2 分鐘）＋清快取（每 30 分鐘）
  try { setInterval(memWatch, 120000); setTimeout(memWatch, 30000); } catch (e) {}
  try { cacheTimer = setInterval(clearCaches, 1800000); } catch (e) {}
  setTimeout(() => checkUpdate(false), 8000);

  app.on('activate', () => showWin());
});

app.on('window-all-closed', () => { /* 留在系統匣 */ });
app.on('before-quit', () => { quitting = true; fileLog('before-quit'); });
app.on('child-process-gone', (e, d) => { fileLog('child-process-gone', d); });
app.on('will-quit', () => {
  fileLog('will-quit');
  try { globalShortcut.unregisterAll(); } catch (e) {}
  try { if (statusTimer) clearInterval(statusTimer); } catch (e) {}
  try { if (psbId) powerSaveBlocker.stop(psbId); } catch (e) {}
});

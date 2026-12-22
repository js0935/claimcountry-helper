// Claim Country Helper — Electron 桌面版（不需要開瀏覽器）
// 把 cc-helper.user.js 注入內嵌頁面；提供系統匣常駐、開機自啟、防休眠、更新提示。
const {
  app, BrowserWindow, Tray, Menu, nativeImage, shell, dialog,
  powerSaveBlocker, Notification, session, clipboard,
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

// ── 單一實例 ──────────────────────────────────────────────
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => showWin());
}

app.setAppUserModelId('com.js0935.claimcountryhelper');
// Windows：避免視窗被遮住時被系統節流（背景仍照常跑）
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');

// ── 工具 ────────────────────────────────────────────────
function log(...a) { try { console.log('[app]', ...a); } catch (e) {} }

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

// ── 視窗 ────────────────────────────────────────────────
function createWindow() {
  win = new BrowserWindow({
    width: 1180,
    height: 860,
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
  win.webContents.on('dom-ready', () => injectHelper(win.webContents));
  win.webContents.on('did-navigate', () => injectHelper(win.webContents));
  win.webContents.on('did-fail-load', (e, code, desc, url, isMainFrame) => {
    if (isMainFrame && code !== -3) log('載入失敗', code, desc, url);
  });

  win.on('close', e => {
    if (quitting) return;
    e.preventDefault();
    win.hide();
    if (!trayHintShown) {
      trayHintShown = true;
      notify('Claim Country Helper', '視窗已縮到系統匣，助手仍在背景執行。要結束請從系統匣圖示選「結束」。');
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

// ── 選單 ────────────────────────────────────────────────
function buildMenu() {
  const template = [
    {
      label: '檔案',
      submenu: [
        { label: '重新載入', accelerator: 'F5', click: () => win && win.reload() },
        { label: '強制重新載入', accelerator: 'CmdOrCtrl+F5', click: () => win && win.webContents.reloadIgnoringCache() },
        { type: 'separator' },
        { label: '縮小到系統匣', accelerator: 'CmdOrCtrl+W', click: () => win && win.hide() },
        { label: '結束', accelerator: 'CmdOrCtrl+Q', click: () => { quitting = true; app.quit(); } },
      ],
    },
    {
      label: '設定',
      submenu: [
        { label: '開機自動啟動', type: 'checkbox', checked: autoStart, click: m => { autoStart = m.checked; applyAutoStart(); } },
        { label: '保持螢幕長亮（防休眠）', type: 'checkbox', checked: keepAwake, click: m => { keepAwake = m.checked; applyPower(); } },
        { type: 'separator' },
        { label: '複製說明頁網址', click: () => clipboard.writeText(RELEASE_PAGE) },
      ],
    },
    {
      label: '說明',
      submenu: [
        { label: '檢查更新…', click: () => checkUpdate(true) },
        { label: '開啟專案網頁', click: () => shell.openExternal('https://github.com/' + REPO) },
        { label: '關於', click: () => dialog.showMessageBox(win, {
          type: 'info',
          title: '關於',
          message: 'Claim Country Helper v' + APP_VER,
          detail: '桌面應用版（Electron）\n遊戲頁：' + GAME_URL + '\n助手腳本：cc-helper.user.js（與 Tampermonkey／Chrome 擴充同一份）\n授權：MIT',
        }) },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// ── 系統匣 ───────────────────────────────────────────────
function buildTray() {
  let img;
  try {
    img = nativeImage.createFromPath(iconPath);
    if (!img.isEmpty()) img = img.resize({ width: 16, height: 16 });
  } catch (e) {}
  if (!img || img.isEmpty()) return;
  tray = new Tray(img);
  tray.setToolTip('Claim Country Helper v' + APP_VER);
  const menu = Menu.buildFromTemplate([
    { label: '顯示視窗', click: () => showWin() },
    { label: '重新載入', click: () => win && win.reload() },
    { type: 'separator' },
    { label: '開機自動啟動', type: 'checkbox', checked: autoStart, click: m => { autoStart = m.checked; applyAutoStart(); } },
    { label: '保持螢幕長亮', type: 'checkbox', checked: keepAwake, click: m => { keepAwake = m.checked; applyPower(); } },
    { type: 'separator' },
    { label: '檢查更新', click: () => checkUpdate(true) },
    { label: '結束', click: () => { quitting = true; app.quit(); } },
  ]);
  tray.setContextMenu(menu);
  tray.on('click', () => {
    if (win && win.isVisible()) win.hide(); else showWin();
  });
}

// ── 更新檢查（主程序不受頁面 CSP 限制）──────────────────
let updateBusy = false;
// 應用版版本是 semver（11.3.0），userscript 是 11.3 → 比較前先正規化
const normVer = v => String(v || '').replace(/\.0+$/, '');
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
          buttons: ['開啟下載頁', '稍後'],
          defaultId: 0,
          cancelId: 1,
          message: '有新版本 v' + remote + '（目前 v' + APP_VER + '）',
          detail: '下載頁：' + RELEASE_PAGE,
        });
        if (r.response === 0) shell.openExternal(RELEASE_PAGE);
      } else {
        notify('Claim Country Helper', '有新版本 v' + remote + '（目前 v' + APP_VER + '）');
      }
    } else if (manual) {
      dialog.showMessageBox(win, { type: 'info', message: '已是最新版 v' + APP_VER });
    }
  } catch (e) {
    if (manual) dialog.showMessageBox(win, { type: 'warning', message: '檢查更新失敗', detail: String(e && e.message || e) });
  } finally {
    updateBusy = false;
  }
}

// ── 啟動 ────────────────────────────────────────────────
app.whenReady().then(() => {
  loadHelper();
  try { session.defaultSession.setUserAgent(UA); } catch (e) {}
  try {
    // 通知權限直接給（助手會用 Notification 提示事件）
    session.defaultSession.setPermissionRequestHandler((wc, permission, cb) => cb(permission === 'notifications' || permission === 'media' || permission === 'clipboard-read'));
  } catch (e) {}

  autoStart = false;
  try { autoStart = !!app.getLoginItemSettings().openAtLogin; } catch (e) {}

  buildMenu();
  buildTray();
  createWindow();
  applyPower();
  setTimeout(() => checkUpdate(false), 8000);

  app.on('activate', () => showWin());
});

app.on('window-all-closed', () => { /* 留在系統匣 */ });
app.on('before-quit', () => { quitting = true; });
app.on('will-quit', () => { try { if (psbId) powerSaveBlocker.stop(psbId); } catch (e) {} });

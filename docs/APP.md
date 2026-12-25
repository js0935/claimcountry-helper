# 桌面應用版（Electron）— 不需要開瀏覽器

Claim Country Helper 除了 Tampermonkey 腳本與 Chrome 擴充外，另提供一個 **Windows 桌面應用**：雙擊圖示就會打開一個小視窗（或縮到系統匣），遊戲在裡面自動跑，助手功能與 userscript 完全相同（同一份 `cc-helper.user.js` 注入）。

> 注意：遊戲本身要連網（點擊、控制度都算在伺服器），所以「不用瀏覽器」不等於「離線」。你不需要另外開 Chrome／Firefox。

## 安裝

| 方式 | 檔案 |
|---|---|
| 安裝版（推薦） | GitHub Releases 的 `Claim Country Helper Setup x.y.z.exe` |
| 免安裝版 | GitHub Releases 的 `Claim Country Helper x.y.z.exe`（單檔執行） |
| 自己編譯 | `npm i` → `npm run app`（開發）／`npm run app:build`（打包） |

## 功能

| 功能 | 說明 |
|---|---|
| 不開瀏覽器 | 視窗就是遊戲頁，助手自動注入 |
| 系統匣常駐 | 關掉視窗不會結束，助手繼續跑；從系統匣圖示可顯示／隱藏／重新載入／結束 |
| **系統匣即時狀態（AA1）** | 系統匣提示與選單第一行顯示「執行中／已停止 · 小時 n/150 · 控制度 n% · 我的國家」，每 5 秒更新 |
| **全域快捷鍵（AA2）** | 視窗隱藏時也能按 `F4` 開始／停止、`F8` 切換「只守不打目標」 |
| **自動更新（AA3）** | 用 `electron-updater` ＋ Release 的 `latest.yml`，下載完會問你要不要立刻重啟安裝 |
| **選單多語系（AA4）** | 跟隨系統語言（繁中／英／日／韓） |
| **系統匣圖示狀態（AA5）** | 執行中綠、停止灰、Turnstile 紅 |
| **離線重試頁（AA6）** | 連不上遊戲時顯示自訂頁面＋「立即重試」，10 秒後自動重試 |
| **縮放（AA7）** | `Ctrl +` / `Ctrl -` / `Ctrl 0`，或選單「設定」 |
| **系統匣開始／停止（AB1）** | 系統匣右鍵直接「開始／停止（F4）」「只守切換（F8）」，不必開視窗 |
| **小工具視窗（AB2／AD6）** | 常駐最上層小視窗（230×72，可拖曳調整大小，最小 180×56，不佔工作列），顯示執行狀態／小時計數／控制度／懸賞；系統匣或選單可開關 |
| **記住視窗位置（AB6）** | 關閉前的位置與大小存在 userData 的 `window.json`，下次開啟還原 |
| **系統匣設定檔切換（AC1）** | 系統匣「設定檔（目前預設組）」子選單列出所有設定檔，點一下即載入（呼叫頁面 `window.__ccLoadProfile`） |
| **小工具位置記憶（AC2）** | 小工具視窗位置存在 `userData/widget.json` |
| **小工具雙擊開主視窗（AC3）** | 小工具 preload 透過 IPC：雙擊開主視窗、右鍵切換開始／停止 |
| **緊急停止（AC4）** | 系統匣「緊急停止」＝停止 ＋ 關閉自主監看 ＋ 開啟只守，並跳系統通知 |
| 防休眠 | `powerSaveBlocker`（`prevent-display-sleep`），比瀏覽器的 Screen Wake Lock 更穩 |
| 背景不節流 | `backgroundThrottling: false` ＋ 關閉 Windows 遮擋節流，視窗最小化或隱藏仍照常點擊 |
| 開機自啟 | 選單「設定 → 開機自動啟動」或系統匣右鍵切換（帶 `--hidden` 啟動不彈窗） |
| 更新提示 | 啟動 8 秒後比對 GitHub raw 的 `@version`，有新版就跳系統通知；選單「說明 → 檢查更新」可手動查 |
| 單一實例 | 重複開啟會直接喚出既有視窗 |
| 通知 | 助手的事件通知（佔領、上限、外星人…）走系統原生通知 |
| UA | 使用一般 Chrome UA，不露出 `Electron/xx` |
| 獨立資料 | 使用 `persist:ccapp` 分割區，設定／`vid` 存在 app 的 userData，不與瀏覽器混用 |

## 快速鍵

| 鍵 | 功能 |
|---|---|
| `F4` | 開始／停止（全域，視窗隱藏也有效） |
| `F8` | 切換「只守不打目標」（全域） |
| `F5` | 重新載入 |
| `Ctrl+F5` | 強制重新載入（清快取） |
| `Ctrl+=` / `Ctrl+-` / `Ctrl+0` | 放大／縮小／重設縮放 |
| `Ctrl+W` | 縮小到系統匣 |
| `Ctrl+Q` | 結束程式 |

## 目錄結構

```
app/
├─ package.json        electron-builder 設定（appId、win 目標 nsis + portable、icon）
├─ main.js             主程序：視窗、系統匣、選單、防休眠、開機自啟、更新檢查、注入助手
├─ preload.js          極簡 preload（只暴露版本資訊）
├─ icon.png            256×256 圖示（scripts/make-icon.mjs 產生）
└─ cc-helper.user.js   由 build.mjs 從 src/ 同步（與 userscript 同一份）
scripts/build-app.mjs  同步腳本 → electron-builder 打包 → dist-app/
scripts/make-icon.mjs  純 Node 產生 icon.png
```

## 開發與打包

```bash
npm i                      # 安裝 electron / electron-builder（devDependencies）
npm run app                # 開發模式直接跑（等同 electron app）
npm run app:build          # 打包 → dist-app/（NSIS 安裝檔 + portable 免安裝）
node scripts/build-app.mjs --dir   # 只產出 win-unpacked 目錄（快）
node scripts/release.mjs 11.12 "notes.md" --app   # 發版時同時本機打包桌面版並上傳到 Release
```

產出（`dist-app/`）：

```
Claim Country Helper Setup 11.3.0.exe   NSIS 安裝檔
Claim Country Helper 11.3.0.exe         portable 免安裝
latest.yml                              更新描述檔
win-unpacked/                           未封裝目錄
```

## 煙霧測試

設定環境變數 `CC_SMOKE=12000` 啟動，程式會在頁面載入 12 秒後輸出：

```
[smoke] {"on":true,"ui":true,"title":"Claim Your Country ...","url":"https://claimcountry.world/"}
```

`on:true` 代表 `window.__CC_HELPER_ON` 已設（助手腳本跑起來了）、`ui:true` 代表面板 `#cc-helper-ui` 已建立，然後自動結束。

## 閃退／異常排查（AE1–AE6）

| 機制 | 說明 |
|---|---|
| 日誌檔 | `%APPDATA%\Claim Country Helper\logs\app.log`（選單「說明 → 開啟日誌資料夾」可打開） |
| 全域例外 | `uncaughtException`／`unhandledRejection` 都會寫進日誌並跳錯誤框 |
| 第二實例 | 程式已在執行中時，再次啟動的那一個會立即退出（看起來像閃退）→ 日誌會寫一行，並喚出既有視窗＋跳通知 |
| 視窗位置 | 記住的座標若不在任何螢幕內（拔掉副螢幕、換解析度）→ 自動改用預設位置，不會開在畫面外 |
| 語言 | `app.getLocale()` 延到 ready 後才呼叫（避免啟動時例外） |
| 頁面當掉 | `render-process-gone` 會自動重新載入（1 分鐘最多 3 次），超過就跳通知請你按 F5 |

## 記憶體（AM1–AM4）

實測（v11.19，跑 45 秒）：合計約 **840–1000 MB**，其中 **GPU 進程約 390 MB**、頁面（Tab）約 360 MB、主程序約 75 MB。
主要來源是遊戲本身（Mapbox 地球地圖＋圖磚＋大量 DOM），助手只佔很小一部分。

| 機制 | 說明 |
|---|---|
| AM1 記憶體監控 | 每 2 分鐘 `app.getAppMetrics()` → 寫入 `app.log`（`mem total=841MB [{type,pid,mb}…]`）；合計 > 1400 MB 自動重新載入頁面 |
| AM2 清快取 | 每 30 分鐘 `session.clearCache()` ＋ `clearCodeCaches()` |
| AM3 選單 | 「說明 → 記憶體資訊」（各進程 MB）、「說明 → 重新載入頁面（釋放記憶體）」 |
| AM4 助手降頻 | `pageText` 快取 2s → 3s；DOM 變動觸發 tick 最短間隔 400ms → 800ms |

手動回收：`F5` 或選單「重新載入頁面（釋放記憶體）」；不用時 `Ctrl+Q` 結束；不要同時開安裝版與免安裝版。

## 自動監測（AG1／AG2）

用 Chrome DevTools Protocol 連進桌面版，讀 console／例外／助手狀態，適合「改 → 打包 → 跑 → 看」的循環。

```bash
node scripts/monitor-app.mjs 60        # 啟動 dist-app 的 exe，監測 60 秒，印出狀態／console／例外
node scripts/probe-app.mjs             # 探針：停助手 → 開「被攻擊中」清單 → 點一列 → 看 sheet 有沒有換
```

- `monitor-app.mjs` 會忽略遊戲頁自己的 CSP 訊息（Cloudflare beacon），只把我們的錯誤算進去
- 每 5 秒輸出：狀態、`點擊60s`、`切換60s`、`X14`、`AF2`、`休息`、`tm`（target-mark 座標）、`claim`（按鈕可見）、設定摘要（autoVote／smartDefend／adaptiveDefend／defendFirst／autoRun）
- 結束時給「點擊效率」摘要，並在「有在跑但 60 秒 0 次點擊」或「切換多於點擊」時加 ⚠
- 兩支腳本都會自動關掉行程（`process.on('exit')` 殺 child）

## 常見問題

**Q：視窗關掉後程式還在？**
A：對，這是刻意的（系統匣常駐）。要真正結束請用系統匣右鍵「結束」或 `Ctrl+Q`。

**Q：第一次要驗證？**
A：遊戲的人機驗證（Turnstile）在應用內照常彈出，點一次即可，跟瀏覽器一樣。

**Q：可以同時開應用版和瀏覽器版嗎？**
A：不建議，兩邊的 `vid` 不同會被當成兩個裝置，且共用同一個 IP 的配額（每 IP 每小時 2500）。

**Q：更新怎麼辦？**
A：應用內「說明 → 檢查更新」會比對版本並開下載頁；或直接下載新的安裝檔覆蓋安裝。

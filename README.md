# claimcountry-helper

[![CI](https://github.com/js0935/claimcountry-helper/actions/workflows/ci.yml/badge.svg)](https://github.com/js0935/claimcountry-helper/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/js0935/claimcountry-helper)](https://github.com/js0935/claimcountry-helper/releases/latest)
[![Install on Greasy Fork](https://img.shields.io/badge/Greasy%20Fork-%E5%AE%89%E8%A3%9D-green)](https://greasyfork.org/zh-TW/scripts/612153)
[![GitHub downloads](https://img.shields.io/github/downloads/js0935/claimcountry-helper/total)](https://github.com/js0935/claimcountry-helper/releases)
[![Greasy Fork installs](https://img.shields.io/greasyfork/dt/612153)](https://greasyfork.org/zh-TW/scripts/612153)
[![Greasy Fork installs/day](https://img.shields.io/greasyfork/dd/612153)](https://greasyfork.org/zh-TW/scripts/612153)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

`https://claimcountry.world/`（**Claim Your Country**）的**自動點擊助手**：
**Tampermonkey userscript** ＋ **Chrome MV3 擴充** ＋ **Windows 桌面應用** 三用，目前版本 **v11.63**。

> 只監看 socket `c` 封包（不偽造 `seq`/`VP`）、不做多帳號並行；所有資料只存在你的瀏覽器 `localStorage`。

<!-- STATS:START -->
> 📊 **下載次數**（每日自動更新，最後更新 2027-01-02 04:36:51 UTC）
>
> - **GitHub Releases 附件下載：415**（92 個 release）
> - **Greasy Fork 安裝：3** · 檢查更新：2
> - 版本明細：[`STATS.md`](STATS.md)
<!-- STATS:END -->

- 線上手冊：https://js0935.github.io/claimcountry-helper/
- 使用教學（詳細）：[`docs/USAGE.md`](docs/USAGE.md)
- 隱私政策：[`docs/PRIVACY.md`](docs/PRIVACY.md) ／ 商店上架清單：[`docs/STORE.md`](docs/STORE.md) ／ Greasy Fork 發佈步驟：[`docs/GREASYFORK.md`](docs/GREASYFORK.md) ／ 發佈統計：[`STATS.md`](STATS.md)
- 英文：[`README.en.md`](README.en.md) ／ 日文：[`README.ja.md`](README.ja.md) ／ 韓文：[`README.ko.md`](README.ko.md)

---

## 目錄

- [這是什麼](#這是什麼)
- [功能總表](#功能總表)
- [安裝](#安裝)
- [快速上手](#快速上手)
- [面板說明](#面板說明)
- [遊戲規則速查（讀 main.js 而來）](#遊戲規則速查讀-mainjs-而來)
- [策略建議](#策略建議)
- [常見問題](#常見問題)
- [專案結構](#專案結構)
- [開發與測試](#開發與測試)
- [版本紀錄](#版本紀錄)
- [隱私與安全](#隱私與安全)
- [授權](#授權)

---

## 這是什麼

Claim Your Country 是一款「用點擊佔領世界地圖」的多人網頁遊戲：玩家屬於某個國家，對目標國連點可降低該國控制度，降到 0 就翻轉成你國家的領土。**claimcountry-helper** 幫你：

1. 自動點擊目標國的 `button.claim`（合成 `pointerdown`、隨機座標、隨機間隔、人類化節奏）
2. 顯示配額（小時池／每日池／補充倒數）與每小時／每日用量
3. 自動切換目標、選國、投票、同盟、聊天任務、外星人入侵
4. 用開關控制風險（上限守衛、反偵測強化、智慧防守、自主監看、時段排程）

### 三種安裝形式

| 形式 | 檔案 | 說明 |
|---|---|---|
| Userscript | `cc-helper.user.js` | Tampermonkey／Violentmonkey；內建 `@updateURL` 自動更新 |
| Chrome 擴充 | `extension/` | MV3；`world: MAIN` 注入；點工具列圖示直接開遊戲網站 |
| **桌面應用（Electron）** | `app/` → `Claim Country Helper Setup x.y.z.exe` | **不需要開瀏覽器**；系統匣常駐、防休眠、開機自啟（詳見 [`docs/APP.md`](docs/APP.md)） |

---

## 功能總表

### 核心點擊

| 編號 | 功能 | 說明 |
|---|---|---|
| U1–U3 | 自動點擊 / 配額顯示 / 太快警告 | 合成 `pointerdown`，隨機座標與間隔；配額列顯示小時池、每日池、補充倒數、預估用完時間；偵測「Too fast for a human」自動停 10 秒 |
| U4 | 上限守衛 | 每小時 150／每日 500（可用「上限」按鈕自訂 X8）；達到後進入封鎖期（W19）到整點／隔天 0 點 |
| U8 | 自動加入求助 | 尊重遊戲的 `helpOff` 設定 |
| U13 | 人味休息 | 每 25–45 次點擊隨機休息 4–12 秒 |
| U16 | 反偵測強化（W17） | 連續點擊不落在同一像素（遊戲 `FP()` 會累計同座標次數）、速度壓到 ≤6/s、間隔抖動 0.8–1.5×、12% 機率多停 300–900ms |

### 目標選擇

| 編號 | 功能 | 說明 |
|---|---|---|
| U6 | 自動切換目標 | 每 20 秒看「被攻擊中」清單換目標 |
| U7 | 自動選下一國 | 目標受保護時自動換下一個可點國家 |
| N8 | 優先防守 | 自己國家在清單中時優先守 |
| N9 | 多目標輪替 | 自己國家 ↔ 攻擊者最多交替 |
| N10 | 進攻模式 | 挑控制度最低的國家 |
| P17 | 目標國導向 | 按鈕顯示「不是目標」時自動點地圖上的 🎯（`.target-mark`） |
| Q28 | 權重選國 | 分數 = `(100 - 控制度) + min(20, 線上士兵/100)` |
| X7 | 投票策略 | 自動投票時先挑控制度最低的國家再投它 |

### 任務與社交

| 編號 | 功能 | 說明 |
|---|---|---|
| U9 | 自動投票 | 按「投票選為目標」 |
| M1 | 每日聊天任務 | 每天在國家聊天發一句（+25 點選） |
| M2 / M3 | 自動申請同盟 / 盟友協助 | 申請加入同盟；優先幫盟友的被攻擊國家 |
| N11 | 自動同盟投票 | 同盟投票分頁按「同意」 |
| X6 / O15 | 任務進度 | 今日點擊對任務 300／800 的進度＋讀任務面板真實進度 |

### 事件

| 編號 | 功能 | 說明 |
|---|---|---|
| P18 | 外星人入侵模式 | 自動開面板（`button.alien-pill`）→ 對母艦（`button.ship`）連點；`.ab-mine` 剩 0 次就停手；可勾「事件期間暫停一般點擊」 |
| Q9 / W3 | 事件提醒與統計 | 整點重置、外星人開始/結束通知；統計平均間隔與下次預估 |
| X1 | 5 秒接手 | 頁面出現「{a}正在進攻／對方停手5秒後你就能進攻」→ 等停手 5 秒再接手 |
| X2 | ⚡ Frenzy 模式 | 偵測「狂熱進行中」→ 通知、速度提高到 `cps+2`（上限 8） |
| O12 / O13 | 預告偵測 | 「⚡ 15分鐘後狂熱」、「外星人入侵 …後」提前 log＋通知 |
| O11 | 依 `refillTiers` 限速 | ≥30 國 4/s、≥20 國 5/s、≥10 國 6/s（大國補得慢） |

### 統計與工具

| 編號 | 功能 | 說明 |
|---|---|---|
| M4 / P15 / W11 | 進度條與歷史圖 | 小時／日進度條；每小時歷史 SVG 折線（W4 月輪轉） |
| W22 / X4 / X5 / X10 | 佔領追蹤 | 配額列顯示「控制度 X%」、控制度曲線、佔領紀錄、成功率 |
| P1 | 重置計數 | 小時／日／統計／封鎖期一起歸零（O22 已處理 flush 覆蓋） |
| P8 / P9 / P14 | 日誌 / 備份 / 診斷 | 日誌持久化、下載 `cc-helper-backup.json`、dump 狀態 JSON |
| P13 | 自測 | 8 項自我檢查寫進日誌 |
| Q23 / X8 | 排程 / 上限 | 時段排程（`09:00-23:00`）、自訂每小時／每日上限 |
| Q18 | Webhook | Discord／Telegram 推播（面板「鉤子」或擴充 options 頁設定） |
| Q25 | 一鍵回報 | 開 GitHub issue 草稿（附診斷 JSON） |
| W1 / W2 | 選擇器健康檢查 | 找不到 `button.claim` 時列出候選按鈕與 class；優先以 class／aria-label 找按鈕 |
| W8 / W7 / P11 | 低調模式 / 震動 / 主題 | 面板半透明＋靜音；手機震動；亮暗主題跟隨系統 |

### 原生佇列（NQ，v11.21 起）與 AI 顧問

| 編號 | 功能 | 說明 |
|---|---|---|
| NQ-1 | 模組辨識 | 找同源 `app-*.js` → 狀態物件形狀＋函式原始碼 SHA-256 指紋（`3f2f…` 入列 `V`、`e970…` 查數 `J`）；對不上退回結構特徵（`.canClick`／`.reduce`），再失敗沿用 DOM 點擊 |
| NQ-2 | 防守 | 只守被攻擊的己方領土（`clickers>0`／`hold<30%`／`atk>=0`／本土）＋ `drifts` 快漂回的征服地（100% 也補）；缺口加權配額；休整／鎖定例外、`myfr` 戰線（`fronts.d`／`dm`） |
| NQ-3 | 進攻 | 鏡射遊戲 `Qc()` 閘門（`lock`／`cdUntil`／別人正在打 `atk`／`fronts.a`／`aliens`／休整／投票目標）；`war_hour` 無視鎖定與冷卻 |
| NQ-4 | 投票 | `votes.on` 時自動投目標、票對齊目標（續期 15 分）、目標被鎖定改投替代；領先者差 1 票優先補票 |
| NQ-5 | 對帳 | 監聽 `42["c",…]` 批次綁 `seq`、`me.ack` 結算；pending 上限 8／6 秒不重送 |
| NQ-6 | 外星人 | `aliens.on` 直接 `V(9999)` 打母艦（不必開 overlay）；人類落後（`hp>human`）提醒一次 |
| NQ-7 | crew／help | 進攻時每 3 秒 emit `crew`；`me.crew` 未滿 → 60 秒一次 emit `help`（CALL FOR HELP） |
| NQ-8 | 變更偵測 | `nqAppBundle`／`mainBundle` 檔名變更 → log＋通知；`nqRules` 關鍵規則變更 → log＋通知；辨識失敗也通知（退回 DOM 點擊） |
| AI | AI 顧問（OpenCode） | 面板勾選＋`AI` 鈕設 key／模型／間隔；走 `GM_xmlhttpRequest`（避開頁面 CSP）；建議的 `targetId`／`target` 給 NQ 選目標加分；`aiManage` 可調設定（5 分鐘節流、可還原） |

### 自主與穩定

| 編號 | 功能 | 說明 |
|---|---|---|
| W18 | 自主監看 | 每秒檢查，出現可點目標（或外星人事件）就自動開始，免按 F4；手動停止後不自動重啟 |
| W19 | 上限封鎖期 | 達上限後封鎖到整點／隔天 0 點，避免「停止→自動開始」無限循環 |
| X14 | 智慧防守 | 守自己國家且控制度已滿 100% → 不浪費點擊，改打目標國；被攻擊（<100%）才點 |
| P4 | 封禁／停權偵測 | `me.banMsg` 出現 → 通知＋自動停止 |
| P5 / Q5 | 分頁鎖與同步 | 8 秒心跳的實例鎖；`BroadcastChannel` 讓其他分頁同步停止 |
| P6 / P7 / O6 | 計時架構 | Worker 計時避開背景節流；單一 ticker；`MutationObserver` 提早反應 |
| N2 / N13 | 斷線與驗證偵測 | WS 斷線或 `me` 超時 → 自動重載；Turnstile 偵測自動暫停 |
| P16 / P10 / W10 | 路由 / 版本 | SPA 路由變化記 log；版本變更記錄；比對 GitHub 最新 `@version` 提示有新版 |

### 效能（O1–O24）

| 編號 | 改動 |
|---|---|
| O1 / O22 | `localStorage` 高頻寫入改 2 秒合併 flush（`setSoon`），重置前後 `flushNow` 防覆蓋 |
| O2 | WS 鉤子只 parse `42["me"` 開頭的封包 |
| O3 / O5 | `pageText()` 用 `textContent`；按鈕清單 `qButtons()` 快取 500ms |
| O4 / O16 | `stat()`／`renderLog()`／`refreshBars()` 節流 250ms，tick 每秒強制刷新 |
| O10 | `waitForEl()` 條件等待取代固定 sleep |
| O19 | `scripts/build.mjs`：`npm run build` 一鍵同步＋檢查＋測試＋印打包指令 |
| O24 | `tests/lint-ids.js`：元素 id 一致性 lint（MISSING／DUPLICATE／測試引用） |

---

## 安裝

### 1. Tampermonkey（推薦）

1. 安裝 [Tampermonkey](https://www.tampermonkey.net/)
2. 開啟 raw 網址，Tampermonkey 會跳出安裝畫面：
   `https://raw.githubusercontent.com/js0935/claimcountry-helper/main/cc-helper.user.js`
   （或 Tampermonkey 儀表板 → Utilities → **Install from URL** 貼同一條）
3. 開 `https://claimcountry.world/` → 左上角出現面板

> 腳本已含 `@updateURL` / `@downloadURL`，之後會自動更新。
> 手動貼上時請確認**第一行是 `// ==UserScript==`**、總行數與 Release 一致（避免複製被截斷）。

#### 其他發佈／安裝入口

| 方式 | 說明 |
|---|---|
| raw URL | `https://raw.githubusercontent.com/js0935/claimcountry-helper/main/cc-helper.user.js`（已可用，一點即安裝） |
| Tampermonkey Install from URL | 儀表板 → Utilities → 貼上上面那條 |
| **Greasy Fork** | https://greasyfork.org/zh-TW/scripts/612153 （ID 612153，版本 **10.6**，已與 GitHub 同步）— Tampermonkey 一點即安裝 |

### 2. Chrome 擴充（MV3）

1. 下載 [最新 Release](https://github.com/js0935/claimcountry-helper/releases/latest) 的 `claimcountry-helper-extension-vX.Y.zip` 解壓（或直接用 repo 的 `extension/`）
2. `chrome://extensions` → 開發人員模式 → **載入未封裝** → 選 `extension/` 資料夾
3. 點工具列圖示 → 直接開啟 `https://claimcountry.world/`（popup 會自動關閉）
4. 圖示右鍵 → 開啟網站 / 開啟 GitHub；擴充選項頁可設 Webhook 與設定 JSON
5. 圖示徽章會顯示目前小時點擊數（`bridge.js` → `background.js` `setBadgeText`）

### 3. DevTools

F12 → Console → 貼上 `cc-helper.user.js` 全文 → Enter。

### 4. 手機

Android 用 **Kiwi Browser**（或 Firefox 手機版）＋ Tampermonkey，貼上腳本後開遊戲網站；面板會自動縮小並可滾動（W21）。

### 5. 桌面應用版（不需要開瀏覽器）

1. 下載 [最新 Release](https://github.com/js0935/claimcountry-helper/releases/latest) 的 `Claim Country Helper Setup x.y.z.exe`（安裝版）或 `Claim Country Helper x.y.z.exe`（免安裝）
2. 執行後視窗直接載入遊戲頁並自動注入助手（與 userscript 同一份 `cc-helper.user.js`）
3. 關掉視窗＝縮到系統匣，助手繼續跑；系統匣右鍵可顯示／重新載入／開機自啟／防休眠／檢查更新／結束
4. 選單「設定 → 開機自動啟動」可讓開機後自動跑（`--hidden` 啟動時不彈視窗）

詳細：[`docs/APP.md`](docs/APP.md)

---

## 快速上手

1. 開遊戲頁 → 面板出現（右上角 `◱` 可縮成小圖示、`–` 可收起、`🌐` 開官網）
2. 按 **我的國家** 打開自己國家面板
3. 按 **開始（F4）**，或勾 **自主監看：自動開始（免按 F4）**
4. 看配額列：`剩 59 ＋每日 600 · refill 30s · 約 15s 用完 · 控制度 42%`
5. 要停就按 **停止（F4）**

---

## 面板說明

### 標頭

| 元素 | 功能 |
|---|---|
| 標題 | `🎯 點擊助手 v9.6`（版本動態顯示） |
| 🌐 | 開 `https://claimcountry.world/` |
| ◱ | 縮成小圖示（記住狀態） |
| – | 收起／展開面板（記住狀態） |
| 拖曳標頭 | 可移動面板位置（記住座標） |

### 狀態列（`#cc-h-status`）常見文字

| 文字 | 意思 |
|---|---|
| `執行中（F4 停止）` | 正在點擊 |
| `等國家面板出現…` | 找不到 `button.claim`（按「我的國家」） |
| `前往目標國…` | P17 正在點 `.target-mark` |
| `保護中，45s 後自動續點` | 目標國保護期，Q6 原地等 |
| `X1 對方正在進攻，等停手 5 秒…` | 別的國家在打，等它停手 |
| `X14 本國 100%，改打目標國` | 智慧防守生效 |
| `自主監看中…（等可點擊目標）` | W18 監看中 |
| `達上限，59 分後自動恢復` | W19 封鎖期 |
| `P5 另一分頁正在執行` | 分頁實例鎖生效 |
| `Turnstile…` / `人味休息中…` / `外星人模式 · 已打 N 次` | 各種暫停／事件狀態 |

### 配額列（`#cc-h-quota`）欄位

| 欄位 | 意思 |
|---|---|
| `剩 N` | **小時池**（定時補回，沒用完不累積） |
| `＋每日 M` | **每日池**（UTC 日 500＋任務獎勵），小時池用完才會動用 |
| `refill Xs` | 小時池下次補回倒數 |
| `約 Ns 用完` | 依目前 cps 估算小時池可撐多久 |
| `原因:…` | `me.why` 代碼（見下方 why 對照表） |
| `控制度 X%` | 目前國家控制度（W22） |

### 按鈕列

| 按鈕 | 功能 |
|---|---|
| 匯出 / 匯入 | 設定 JSON（支援 P9 備份檔：settings＋stats＋hist） |
| CSV | 匯出日誌 CSV |
| 鍵 | 自訂三個快捷鍵（預設 F4/F8/F9） |
| 重置 | 小時／日／統計／歷史／封鎖期歸零（P1） |
| 日誌 | 複製完整日誌（最多 60 條） |
| 診斷 | dump 狀態 JSON（版本、running、me、alien、log…） |
| 自測 | 8 項自我檢查寫進日誌 |
| 備份 | 下載 `cc-helper-backup.json` |
| 鉤子 | 設定 Webhook URL |
| 排程 | 時段排程 `HH:MM-HH:MM`（留空=不限） |
| 統計 | 歷史、佔領紀錄、成功率、任務進度、持有國數 |
| 回報 | 開 GitHub issue 草稿（附診斷 JSON） |
| 上限 | 自訂每小時／每日上限（預設 150／500） |

### 開關（常用 4 個在外面，其餘在「進階開關 ▾」）

| 開關 | 預設 | 說明 |
|---|---|---|
| 自動加入求助 | 開 | 求助 banner 出現時自動按 |
| 自動切換目標 | 開 | 每 20 秒看「被攻擊中」清單 |
| 自動選下一國 | 開 | 目標受保護時換下一個 |
| 人味休息 | 開 | 每 25–45 次休息 4–12 秒 |
| 自動投票 | 關 | 每 5 分鐘按「投票選為目標」 |
| 通知 | 關 | 桌面通知＋嗶聲（低調模式會靜音） |
| 多目標輪替 | 開 | 自己國家 ↔ 攻擊者最多 |
| 進攻模式 | 關 | 挑控制度最低 |
| 自動同盟投票 | 關 | 同盟投票按同意 |
| 每日聊天任務 | 開 | 每天發一句話 |
| 自動申請同盟 | 關 | 每 5 分鐘嘗試申請 |
| 盟友協助 | 關 | 優先幫盟友被攻擊的國家 |
| 外星人模式 | 開 | 事件期間打母艦（P18） |
| 外星人期間暫停一般點擊 | 關 | 事件期間暫停一般點擊 |
| 權重選國（Q28） | 關 | 依分數選國 |
| 低調模式 | 關 | 面板半透明＋靜音 |
| 自主監看（免按 F4） | 關 | 出現可點目標自動開始（W18） |
| 每小時 150／每日 500 上限守衛 | 開 | 達上限停止並封鎖（W20／W19） |
| 反偵測強化 | 開 | 不重複座標＋人性間隔（W17） |
| 投票選最低控制度（X7） | 關 | 投票前先挑最低控制度國家 |
| 智慧防守：本國 100% 就不點（X14） | 開 | 守家滿 100% 改打目標國 |

### 快捷鍵

| 鍵 | 功能 |
|---|---|
| `F4` | 開始／停止 |
| `F8` | 暫停／繼續 |
| `F9` | 切換「自動加入求助」 |

---

## 遊戲規則速查（讀 `main.js` 而來）

### 配額

| 規則 | 值 |
|---|---|
| `clicksPerSecond` | 8（每秒最多 8 次） |
| `hourlyClicks` / `dailyClicks` | 150 / 500（小時池每小時補回上限；每日池 UTC 日重置） |
| `refillTiers` | `[[0,3,150],[10,4,100],[20,5,75],[30,6,60]]` → 依持有國數：0–9 每 3 分補 150、10–19 每 4 分補 100、20–29 每 5 分補 75、30+ 每 6 分補 60 |
| `hourlyClicksPerIp` | 2500（每 IP 硬上限） |
| `newVisitorsPerIpDay` | 8；`blockDatacenters: true`（機房／VPN IP 只能看） |
| 任務 | Tap 300／800、Defend 100、Attack 200、Help claim 3、發 X +300/天；每小時最活躍國家 +500 |

### 佔領

| 規則 | 說明 |
|---|---|
| `each tap lowers the owner's hold. At 0 the country flips to your nation with {p} hold.` | 每次點擊降控制度，到 0 翻轉 |
| `taps on countries your nation owns add hold` | 點自己的國家加控制度（上限 100%） |
| `after a claim a country is protected for {m} min. Only {a} itself can attack it then` | 佔領後保護約 15 分鐘，只有原主能反攻 |
| `while a nation attacks a country, other nations have to wait. When the attackers stop tapping for 5 seconds, anyone can take over` | 同時只有一個進攻方；停手 5 秒換人 |
| `claimCooldownPer100:5`（min 5, max 15） | 佔領後冷卻＝每 100 線上玩家 5 分鐘 |
| `empireRest:[[10,2,5],[20,3,10],[30,1,10]]` | 持有 10／20／30 國會進 rest |
| `voteMin:3` / `voteTtlMin:15` | 3 票換目標、投票 15 分鐘有效 |
| 事件 | `⚡ Frenzy`（約每 3 小時、20 分鐘、1.5×、無保護、無等待）、`weekend_war`（1.5×）、`double_defense`（守本土 ×2）、`aliens`（每 6 小時，輸了每國掉 2 國，10 國以上掉 5 國） |

### `me.why` 代碼（助手會自動對應冷卻）

| 代碼 | 意思 | 助手冷卻 |
|---|---|---|
| `fast` | Too fast for a human! Wait 10 seconds. | 10s |
| `slow` | Suspected bot activity. Wait 10 seconds. | 10s |
| `botw` | Suspected bot activity. Wait 10 seconds. | 10s |
| `bot` | Suspected bot activity. Wait 5 minutes. | 5 分鐘 |
| `check` | Quick check that you are human… | 15s |
| `dup` | One player per internet connection… | 顯示 |
| `no_country` | 無法判定國家（只能觀看） | 顯示 |
| `vpn_zh` | VPN／資料中心網路（只能觀看） | 顯示 |
| `banned` / `paused` / `break` | 被封鎖／遊戲暫停／賽季休息 | 顯示 |

---

## 策略建議

```
速度 6/s（反偵測開 → 上限 6）
☑ 自主監看（免按 F4）  ☑ 自動切換目標  ☑ 自動選下一國  ☑ 人味休息
☑ 權重選國（Q28）／☑ 進攻模式  ☑ 投票選最低控制度（X7）
☑ 外星人模式  ☑ 反偵測強化  ☑ 智慧防守（X14）  ☑ 上限守衛
排程：抓 Frenzy 前 15 分鐘預告 → 開打（X2 會自動 cps+2）
```

- 平常不要點控制度 100% 的自己國家（X14 已處理）
- 佔領成功後立刻換下一國（X3 已處理）
- 保護期內的國家不要浪費點擊（Q6／X11 會顯示倒數）
- 大國（持有 30+ 國）補得慢，速度上限自動壓到 4/s（O11）

---

## 常見問題

| 問題 | 原因與解法 |
|---|---|
| 一直出現「達每小時上限 150，已停止」 | 是助手自己的 U4 守衛（不是遊戲）。到上限會封鎖到整點（W19）；想立刻解除按「重置」，或關掉「上限守衛」開關（W20），或用「上限」按鈕改數字（X8） |
| 「剩 659 / 上限 59」是什麼 | v8.5 前是顯示錯誤；現在顯示「剩 59 ＋每日 600」（小時池＋每日池） |
| 按了沒反應 | 國家面板沒開（按「我的國家」）；或目前國家「不是目標」（P17 會自動導向） |
| 目標受保護 | 剛被佔領的國家有保護期；Q6 原地等（≤90s）或 U7 換下一國 |
| 出現 Turnstile 驗證 | 助手自動暫停，人工通過後自動繼續 |
| 一直重啟／停止 | 舊版 v8.3 的 bug；v8.4 起有 W19 封鎖期 |
| 遊戲改版失效 | 日誌會有「W1 找不到 claim 按鈕，候選: …」或「U12 bundle 已變更」；按「回報」開 issue |
| 手機面板太長 | v8.7 起面板可滾動＋進階開關收合 |
| 多分頁同時開 | P5 實例鎖擋第二個分頁；Q5 同步停止 |
| 想改設定 | 面板「匯出／匯入」JSON；備份檔可用「匯入」還原（Q4） |

---

## 專案結構

```
cc-helper.user.js        # 主腳本（userscript，單檔）
extension/
  manifest.json          # MV3（world: MAIN + bridge.js 隔離世界）
  content.js             # = cc-helper.user.js（由 npm run build 同步）
  background.js          # 圖示點擊開站、右鍵選單、徽章
  bridge.js              # 讀 localStorage → 圖示徽章
  popup.html / popup.js  # 點圖示自動開站並關閉
  options.html / options.js # 選項頁（連結、Webhook、設定 JSON）
  _locales/{zh_TW,en}/messages.json
  icon16/48/128.png
tests/
  smoke-test.js          # 遊戲頁 console 貼上跑的 8 項檢查
  static-check.js        # 靜態檢查（124 項）
  lint-ids.js            # 元素 id 一致性 lint（O24）
  dom-test.js            # jsdom 端到端測試（51 項，跑 tests/mock.html）
  e2e-live.mjs           # Playwright 真站煙霧測試（AA16，未安裝 playwright 會略過）
  mock.html              # 本地模擬頁（假 claim 按鈕、保護倒數、外星人面板）
app/                     # 桌面應用版（Electron，不需要開瀏覽器）
  package.json           # electron-builder 設定（nsis + portable）
  main.js                # 視窗、系統匣、選單、防休眠、開機自啟、更新檢查、注入助手
  preload.js             # 極簡 preload
  icon.png               # 256×256 圖示（scripts/make-icon.mjs 產生）
  cc-helper.user.js      # 由 build.mjs 同步（與 userscript 同一份）
scripts/build.mjs        # 一鍵：同步 content.js／app ＋版本檢查＋跑測試＋印打包指令
scripts/build-app.mjs    # 桌面版打包（electron-builder → dist-app/）
scripts/make-icon.mjs    # 純 Node 產生 app/icon.png
scripts/release.mjs      # 一鍵發版（bump／build／zip／commit／tag／push／gh release；加 --app 會同時本機打包桌面版）
scripts/fetch-stats.mjs  # 抓 Greasy Fork＋GitHub 下載數 → STATS.md
docs/
  USAGE.md               # 詳細使用教學
  APP.md                 # 桌面應用版說明
  PRIVACY.md             # 隱私政策
  STORE.md               # Chrome Web Store 上架清單
  index.html             # GitHub Pages 首頁
.github/workflows/ci.yml # CI：語法、manifest、static、lint、dom-test
.github/workflows/app.yml # 桌面版打包並附加到 Release
```

---

## 開發與測試

```bash
npm ci                 # 安裝 dev 依賴（jsdom）
npm run build          # 同步 content.js + 版本檢查 + static + lint + dom-test + 印打包指令
npm run test           # check + static + lint + dom-test
npm run test:static    # 只跑靜態檢查
npm run test:lint      # 只跑元素 id lint
npm run test:dom       # 只跑 jsdom 端到端測試
```

- 版本號必須三處一致：`cc-helper.user.js` 的 `@version`、`const VERSION`、`extension/manifest.json`
- 修改 `cc-helper.user.js` 後要 `npm run build`（會同步 `extension/content.js`）
- CI（GitHub Actions）在 push／PR 時跑：`node --check` × 5、manifest JSON、static-check、lint-ids、dom-test
- 提交訊息（commit message）與 Issue／PR 模板都用**繁體中文**（例：`修正：控制度只取目前看的國家（v9.7）`）

---

## 版本紀錄

| 版本 | 重點 |
|---|---|
| v7.6 | 面板標題動態版本、schema 2 清理灌爆計數、delta 修正 |
| v7.7–7.8 | Q3 自動更新、Q2 右鍵選單、Q4 備份還原、Q5 多分頁同步、Q6 保護倒數、Q7 預測、Q8 原因、Q9 事件提醒、Q18 webhook、Q15 i18n、Q14 options、Q12 mock 頁 |
| v7.9–8.0 | Q20 多語系、Q21 popup、Q23 排程、Q24 手機 UX、Q25 回報、Q26 Pages、Q28 權重選國、Q29 統計、Q19 英文 README、Q22 jsdom 測試 |
| v8.1–8.2 | W1 健康檢查、W2 class 找按鈕、W3 外星人統計、W4 月輪轉、W5 全設定匯出、W6 倒數、W7 震動、W8 低調、W9 徽章、W10 新版提示、W11 SVG 圖、W13 日韓 README、W14 商店文件、W15 模板、W16 Dependabot |
| v8.3 | W18 自主監看（免按 F4） |
| v8.4 | W19 上限封鎖期（修「停止→自動開始」無限循環） |
| v8.5 | W20 配額顯示修正（小時池＋每日池）、上限守衛開關 |
| v8.6 | W17 反偵測強化（不重複座標、≤6/s、jitter、why 代碼冷卻） |
| v8.7 | W21 面板可滾動＋進階開關收合 |
| v8.8 | W22 控制度顯示＋佔領成功通知 |
| v9.0–9.1 | X1 5 秒接手、X2 Frenzy、X3 成功換目標、X4 控制度曲線、X5 佔領紀錄、X6 任務進度、X7 投票策略、X8 自訂上限、X9 效能、X10 成功率、X11 倒數常駐 |
| v9.2 | O1–O20 效能（合併寫入、只 parse me、節流 DOM、按鈕快取、MutationObserver、waitForEl、refillTiers 限速、Frenzy/外星人預告、build 腳本） |
| v9.3 | O21 invalidateButtons、V4 webhook 測試、審計 |
| v9.4 | O22 `flushNow` 防重置被待寫入覆蓋（含回歸測試） |
| v9.5 | O24 元素 id lint（build／CI 接入） |
| v9.6 | X14 智慧防守（本國 100% 就不點） |
| v9.7 | W22b 控制度只取目前看的國家（排除 `.lrow` 清單） |
| v9.8 | Y1 readHold 多來源、Y2 佔領紀錄含國名、Y4 狂熱日曆、Y6 自適應守攻、Y7 保護期投票、Y8 只守模式、Y10 預設組、Y11 歷史 CSV、Y14 release 腳本、Y16 mock 頁 lrow |
| v9.9 | Y3 why 日／韓文、Y12 多 Webhook |
| v10.0 | Y5 成功率條、Y9 面板分頁（主頁／工具／日誌）、Y15 popup 即時狀態 |
| v10.1 | Y17 Telegram webhook 格式（form `chat_id` + `text`） |
| v10.2 | Y13 模組化（`src/*.js` 九檔＋build 合併，輸出逐位元相同）、W17 門檻 3→6px |
| v10.3 | userscript 標頭補 `@author`／`@homepageURL`／`@supportURL`／`@license`／`@icon`、`@name` 去掉 v7 |
| v10.4 | 搜尋友善：`@name:en`／`@description:en`、關鍵字 `claimcountry.world`／`auto clicker`／`claim helper` |
| v10.5 | 補 `@description:zh-TW`（Greasy Fork 驗證要求） |
| v10.6 | 移除 `@name:zh-TW`／`@description:zh-TW`（預設已是繁中），只留英文變體；解決 Greasy Fork「@description:zh-TW 不能為空白」 |
| v10.7 | Y18 `myName` 解析（從「你為網路連線所在的國家（X）而戰」抓自己的國家），讓 N8 優先防守／N9 輪替真的生效 |
| v10.8 | Y19 自動加入求助只按 `div.invite.help button.ijoin`（JOIN），不再誤按 `.invite.claimed` 的 SHARE |
| v10.9 | Y20 自動回防（自己被攻擊時優先回本國）、Y21 保持螢幕長亮（Screen Wake Lock，手機用） |
| v11.0 | Z1 自動呼叫支援、Z3 手機文件、Z4 Webhook 事件過濾、Z5 成功率折線、Z6 目標切換紀錄、Z7 mock 頁 JOIN/SHARE、Z8 pageText 降頻、Z9 預設組 5 組、Z10 外星人倒數、Z11 Turnstile 提示、Z12 上限動態分配、Z13 歷史 168 小時、Z14 長按開始＝只守、Z15 popup 更多狀態 |
| v11.1 | Z2 面板文字多語系（`I18N` 字典 + `localizeUi()`，en 全譯、ja/ko fallback） |
| v11.2 | Y22 W10 新版提示改用 `GM_xmlhttpRequest`（`@grant`＋`@connect`），修正遊戲頁 CSP 擋 `fetch` 的 console 紅字 |
| v11.63 | 修：AI 顧問在 Chrome 擴充／桌面版不能動作（頁面 CSP 擋 fetch、沒有 GM_xmlhttpRequest）→ 擴充走 bridge→background 代送、桌面版走主程序 IPC 代送 |
| v11.62 | 修：Turnstile 驗證卡期間 `checkDisconnect` 不再自動重載（避免重載→重新要 token 的驗證迴圈） |
| v11.61 | 修：桌面版自動更新 404 — electron-builder 產物名含空白（GitHub 轉成點），`latest.yml` 卻寫破折號；改用無空白 `artifactName`，build-app 新增檔名一致性檢查 |
| v11.60 | NQ：`state.bounty` 同步到 `S.bounty`（DOM 側懸賞顯示／優先邏輯也能用） |
| v11.59 | NQ 可用時略過 DOM 巡邏（`patrolOwned`）與保護期自動換國（`autoNextTarget`），避免開清單／移動地圖 |
| v11.58 | AI 顧問：`aiAuto` 才自動套用動作；只開 `aiManage` 時只調設定（不動動作） |
| v11.57 | NQ：國碼表抓取退避（5 秒一次、最多 20 次、hello 重置） |
| v11.56 | 修：`nqEnsureCodes` 從未呼叫 → `NQ.codes` 永遠 null（AI target 名對不到 id、log 只有 `#id`） |
| v11.55 | NQ：`uncertain`（序號不同步）在 `me.ack` 到且 pending 空時自動重新同步 |
| v11.54 | 外星人：`alienMode` 關閉但事件進行中 → 暫停一般點擊（不白點被擋的 claim） |
| v11.53 | 外星人：`nqAlienTap` 不再被 pending 擋、失敗 log 原因、alienMode 關閉提示 |
| v11.52 | AI 顧問：模型名正規化（`GLM-5.3-Flash` → `z-ai/glm-5.3-flash`） |
| v11.51 | 修：外星人事件結束後卡在事件中（處理 `alienEnd` ＋ `nqAlienOn()` 以 `end` 過期判定） |
| v11.50 | NQ：懸賞目標在投票時也加分（votes.on 時要靠投票鎖定懸賞國） |
| v11.49 | NQ：活動預告（`war_hour` 15 分前、`aliens` 5 分前通知） |
| v11.48 | AI 顧問：自訂 API Base（NVIDIA 可用）、`max_tokens` 1200、支援 `reasoning_content` |
| v11.47 | NQ：規則變更偵測（`nqRules` 存 29 個關鍵規則，變了 log＋通知） |
| v11.46 | U12：main bundle 變更偵測改存 `mainBundle`（不硬編碼檔名） |
| v11.45 | NQ：app bundle 變更偵測（`nqAppBundle`）、辨識失敗也通知 |
| v11.44 | AI 設定保護：`aiApplySettings` 5 分鐘節流＋改前快照 `S.aiPrev`（按 AI 鈕可還原） |
| v11.43 | NQ：投票目標被鎖定 → 改投替代目標（推動換目標） |
| v11.42 | AI 顧問 prompt 調校（NQ 狀態欄位＋規則重點）、支援 `targetId` |
| v11.41 | NQ：原生進攻時 emit `crew`；`me.crew` 未滿 → 60 秒一次 emit `help`（CALL FOR HELP） |
| v11.40 | NQ：外星人事件人類落後（`aliens.hp > human`）提醒一次 |
| v11.39 | NQ：AI 顧問目標 → 原生選目標加分；P14 診斷輸出加 NQ 狀態 |
| v11.38 | AI 顧問修正：改用 `GM_xmlhttpRequest`（頁面 CSP 會擋 fetch）＋ `@connect opencode.ai` |
| v11.37 | NQ：`me.rk`（帝國休息倒數）→ `rk[0]=1` 先守；`votes.top` 差 1 票優先補票 |
| v11.36 | NQ：懸賞狀態追蹤＋懸賞目標攻擊加分 +600 |
| v11.35 | NQ：賽季結束 <1h 提醒、任務全完成提醒、O15 任務進度改讀 `state.me.missions` |
| v11.34 | NQ：票對齊目前目標（續期 15 分）、漂回被防線擋住 <5 分時通知一次 |
| v11.33 | NQ `nqStep`：帝國懲罰（`empireStep`）→ 小國先攻、大國先守 |
| v11.32 | NQ：超級大國征服地 +20% 攻力加分、我方反抗期守征服地加權 |
| v11.31 | NQ：外星人入侵時原生打母艦（`V(9999)`）；`alienActive()` 也看 `state.aliens.on` |
| v11.30 | NQ：攻方上限（`atkCapBase`／`atkCapRatio`）— 攻方飽和轉目標、守方被壓加權 |
| v11.29 | NQ：`nqStep` 統一調度（一般先守；`war_hour`／`weekend_war` 先攻；`defendOnly` 只守） |
| v11.28 | NQ：大國無目標自動投票、`votes.no` 以國家計、家園優勢加權、Frenzy cps+2 |
| v11.27 | NQ：大國投票閘門（`votes.on` 只打投票目標）、原生 vote 發送、`drifts` 漂回維護 |
| v11.26 | NQ：讀狀態 `cdUntil`、`double_defense` 本土加權、Frenzy 以 `events(war_hour)` 判斷 |
| v11.25 | NQ：原生進攻（claim）鏡射遊戲 `Qc()` 閘門；投票目標／低控制度優先；`drifts` 快漂回優先防守 |
| v11.24 | NQ：防守主路徑（不開被攻擊清單、不移動地圖）、人味休息套用 |
| v11.23 | NQ：只守被攻擊領土（`clickers>0`／`hold<30%`／`atk>=0`／本土） |
| v11.22 | NQ：hello 缺欄位時由狀態補齊（`timeScale`／`clockOffset`／`paused`／`me.nation`）、`paused` 暫停防守 |
| v11.21 | **NQ 原生佇列整合**：app 模組指紋辨識（`V`／`J`）、ack 對帳、休整／鎖定、`myfr` 戰線、缺口加權配額、`navigator.locks` 多分頁互斥 |
| v11.20 | AM1 記憶體監控（每 2 分鐘 `app.getAppMetrics()`，>1400MB 自動重載）、AM2 每 30 分鐘清快取、AM3 選單「記憶體資訊／重新載入頁面」、AM4 助手降頻（pageText 3 秒、DOM 觸發 800ms） |
| v11.19 | AF12 巡邏改等清單出現（最多 3 秒）＋巡邏期間主迴圈讓開、AF13 巡邏改「分批打開、游標輪流」（因為搜尋清單的「被佔領」列只有國旗沒有國名文字） |
| v11.18 | AF11 巡邏防守：用遊戲「搜尋」清單列出己方佔領國，控制度 < 100% 就切過去守（30 秒內門檻固定 100%，不受自適應 Y6 影響）；AG6 打包前清掉 dist-app 舊版與中間檔 |
| v11.17 | AF10 自適應 Y6 開啟時每 5 分鐘提示「門檻 60%、要守到 100% 請關閉」；AG4 監測新增母艦點擊數（`母艦60s`） |
| v11.16 | AF7 沒有需要防守的國就不切國、AF8 沒有投票目標時 60 秒冷卻（不再每 8 秒空轉）、AF9 沒有投票目標時用「搜尋」清單找敵國來打；AG4 監測加入點擊效率統計（點擊／切換／X14／AF2／休息） |
| v11.15 | AF3–AF6 修正「防守↔目標」來回切換（達門檻不回防、U7 不選已達門檻本國、切國 2 秒緩衝、找不到目標標記改走清單）；AG1／AG2 桌面版自動監測與探針腳本（CDP） |
| v11.14 | AF1 X14 智慧防守改用「當下」讀到的控制度（避免切國後讀到上一國的 100% 而誤跳走）、AF2 新增開關「防守優先：被攻擊國控制度最低的先守」 |
| v11.13 | AE1–AE6 閃退防護：崩潰日誌 `userData/logs/app.log`、`uncaughtException`／`unhandledRejection` 記錄、第二實例提示、視窗邊界驗證、`app.getLocale()` 延後到 ready、渲染程序當掉自動重載、選單「開啟日誌資料夾」 |
| v11.12 | AD8 `release.mjs` 加 `--app`：發版時同時本機打包 Electron（NSIS＋portable）並上傳到 Release，`dist-app` 不再落後 |
| v11.11 | AD3 懸賞目標優先（U6／U7 選國時優先選懸賞國）、AD4 配額列與系統匣／小工具顯示懸賞倒數、AD5 懸賞紀錄與到期處理、AD6 小工具視窗可調大小並記憶、AD7 每日彙總折線圖 |
| v11.10 | AD2 自動加入懸賞任務（bounty）：看到「加入懸賞任務／Join bounty」按鈕就自動按，log 記下目標國與剩餘時間（15 秒最多一次） |
| v11.9 | AD1 修正 `navigator.vibrate` 的 console 錯誤（先檢查 `navigator.userActivation.hasBeenActive` 才震動／播音） |
| v11.8 | AC1 系統匣設定檔切換、AC2 小工具視窗位置記憶、AC3 小工具雙擊開主視窗（IPC）、AC4 緊急停止、AC5 日誌／診斷附環境資訊、AC6 英日韓 README 同步 |
| v11.7 | AB1 系統匣開始／停止與只守切換、AB2 小工具視窗（always-on-top）、AB3 多設定檔、AB4 每日彙總（60 天）、AB5 通知等級接上（success／warn）、AB6 記住視窗位置大小、AB7 統計顯示每日彙總與事件數、AB8 CSV 含事件回放 |
| v11.6 | AA1 系統匣即時狀態、AA2 全域快捷鍵 F4／F8、AA3 桌面自動更新（electron-updater）、AA4 選單多語系、AA5 托盤圖示狀態、AA6 離線重試頁、AA7 縮放；AA8 統計折線、AA9 國家白／黑名單、AA10 通知格式（Discord embed／ntfy）、AA11 日韓介面補完、AA12 常態分佈反偵測、AA13 各國控制度清單、AA14 智慧排程、AA15 事件回放、AA16 mock Turnstile＋Playwright 真站煙霧腳本 |
| v11.5 | 修正 `--hidden` 開機自啟參數沒被處理（原本還是會彈窗）；補靜態檢查 |
| v11.4 | 修正 app 版本比較（`11.3.0` vs `11.3` 會被誤判為有新版）；Y23 桌面應用版上架 Release（安裝檔＋免安裝＋latest.yml） |
| v11.3 | Y23 **桌面應用版（Electron）**：`app/`（不需要開瀏覽器）、系統匣常駐、防休眠、開機自啟、背景不節流、更新提示、單一實例；`scripts/build-app.mjs` 打包 NSIS＋portable；`.github/workflows/app.yml` 自動出包並附加到 Release |

---

## 隱私與安全

- **不收集**任何帳號、密碼、Cookie、瀏覽紀錄；沒有後端、沒有分析
- 只寫 `localStorage`（`c c h:` 前綴）與擴充的 `chrome.storage.local`
- 只連線：`claimcountry.world`（遊戲）、`raw.githubusercontent.com`（版本檢查）、你自己填的 Webhook
- 只**監看** socket 封包，不偽造 `seq`/`VP`，不做多帳號並行
- 詳細：[`docs/PRIVACY.md`](docs/PRIVACY.md)

---

## 授權

MIT — 見 [`LICENSE`](LICENSE)

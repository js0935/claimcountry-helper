# 使用教學（Claim Your Country 點擊助手 v8.8）

## 一、安裝

### 桌機 — Tampermonkey（推薦）
1. Chrome/Edge 安裝 Tampermonkey
2. Tampermonkey → 建立新指令碼 → 貼上 `cc-helper.user.js` 全文 → Ctrl+S
3. 開 `https://claimcountry.world/`，左上角出現面板

### 桌機 — Chrome 擴充（MV3）
1. `chrome://extensions` → 開發人員模式 → 載入未封裝項目 → 選 `extension/` 資料夾
2. 點工具列上的圖示 → 直接開啟 `https://claimcountry.world/`
3. 遊戲分頁載入後左上角出現面板（`world: MAIN` 注入）

### 手機
1. Android 用 **Kiwi Browser**（或 Firefox 手機版）＋ Tampermonkey 擴充
2. 用「新增腳本」貼上 `cc-helper.user.js` 全文並儲存
3. 開 `https://claimcountry.world/`（面板自動縮小配合手機畫面）

## 二、基本操作

1. 先按 **我的國家**（面板上）→ 打開自己國家的面板
2. 按 **開始（F4）** → 助手自動點擊 `button.claim`
3. 配額列顯示「剩 N / 上限 M」與補充倒數；進度條顯示每小時 150 / 每日 500
4. 按 **停止（F4）**

> 只有「目標國」的 `button.claim` 能點。若面板顯示「不是目標」，助手（P17）會自動點地圖上的 🎯 標記導向目標國。

## 三、快捷鍵（按「鍵」按鈕可自訂）

| 鍵 | 功能 |
|---|---|
| F4 | 開始 / 停止 |
| F8 | 暫停 / 繼續 |
| F9 | 切換「自動加入求助」 |

## 四、開關說明

| 開關 | 說明 |
|---|---|
| 自動加入求助 | 求助 banner 出現時自動按「加入」 |
| 自動切換目標 | 每 20 秒看「被攻擊中」清單換目標 |
| 自動選下一國 | 目標受保護時自動換下一個可點國家 |
| 人味休息 | 每 25–45 次點擊隨機休息 4–12 秒 |
| 自動投票 | 每 5 分鐘按「投票選為目標」 |
| 通知 | 桌面通知＋嗶聲 |
| 多目標輪替 | 自己國家 ↔ 攻擊者最多交替 |
| 進攻模式 | 挑控制度最低的國家（解放/攻擊） |
| 自動同盟投票 | 同盟投票分頁按「同意」 |
| 每日聊天任務 | 每天自動在國家聊天發一句話（+25 點選） |
| 自動申請同盟 | 每 5 分鐘嘗試按「申請加入」 |
| 盟友協助 | 優先幫盟友的被攻擊國家 |
| **外星人模式（P18）** | 外星人入侵事件期間：自動開面板 → 對「母艦」連點；`.ab-mine` 剩 0 次就停手 |
| **外星人期間暫停一般點擊** | 事件期間（還有外星人點數時）暫停一般 `button.claim`，事件結束自動回正常 |
| **自主監看：自動開始（免按 F4）** | 開著就會每秒檢查：出現可點的目標國（或外星人事件）→ 自動開始；你手動按停止後不會自動重啟（W18） |
| **每小時 150／每日 500 上限守衛** | 預設開。達上限就停止並封鎖到整點／隔天 0 點；不想被停可關閉（W20） |
| **反偵測強化（W17）** | 預設開。連續點擊不落在同一像素（遊戲會累計同座標次數）、速度壓到 ≤6/s、間隔抖動更大、偶爾多停一下；`me.why` 代碼（fast/slow/bot/botw/check…）會自動換算冷卻（bot=5 分鐘） |

## 四之二、配額怎麼看（遊戲規則）

遊戲的點擊配額分兩層（`main.js` 規則原文：*clicks refill to {n} (unused ones don't add up) … everyone gets {d} daily clicks (UTC day) … used when the {n} run out*）：

| 欄位 | 意思 |
|---|---|
| 配額列「剩 **N** ＋每日 **M**」 | N＝**小時池**（定時補回、沒用完不累積）；M＝**每日池**（UTC 日 500＋任務獎勵），小時池用完才會動用 |
| `補充 Xs` | 小時池下次補回倒數 |
| `約 Ns 用完` | 依目前速度（cps）估算小時池還能撐多久 |
| 面板標題 🎯 小圖示數字 | 小時池＋每日池總剩餘 |

上限守衛的 150／500 是照遊戲 `rules.hourlyClicks = 150`、`dailyClicks = 500` 模擬的「保險」，不是遊戲強制；關掉就只受遊戲本身配額限制。

## 五、按鈕列

| 按鈕 | 說明 |
|---|---|
| 匯出 / 匯入 | 設定 JSON（剪貼簿） |
| CSV | 匯出日誌 CSV（含 stats 一行） |
| 鍵 | 自訂三個快捷鍵 |
| **重置（P1）** | 把 hourly / daily / stats / hist 歸零 |
| **日誌（P8）** | 複製完整日誌（最多 60 條，持久化在 localStorage） |
| **診斷（P14）** | dump 狀態 JSON（running / me / alien / 設定） |
| **自測（P13）** | 跑 8 項自我檢查並寫進日誌 |
| **備份（P9）** | 下載 `cc-helper-backup.json`（設定＋統計＋歷史） |
| 標頭 **🌐** | 開 `https://claimcountry.world/` |
| 標頭 **◱** | 縮成小圖示 |
| 標頭 **–** | 收起面板 |

## 五之二、怎麼「佔領」一個國家

`main.js` 規則原文：

- `each tap lowers the owner's hold. At 0 the country flips to your nation with {p} hold.`
- `while a nation attacks a country, other nations have to wait. When the attackers stop tapping for 5 seconds, anyone can take over.`
- `just claimed · can be attacked in {t}`（剛佔領有保護期，約 15 分）
- `⚡ Frenzy`：20 分鐘活動，佔領 1.5×、無保護、無等待

佔領不是一顆按鈕，而是**對目標國（地圖上的 🎯）連點，把控制度打到 0** 就翻轉；助手做的就是這件事：

1. P17 自動導向目標國（按鈕顯示「不是目標」時點 `.target-mark`）
2. 連點 `button.claim`（U6／N10／Q28 決定要打哪國）
3. 配額列顯示「· 控制度 X%」（W22）
4. 翻轉時頁面出現「你幫助佔領了…」→ 助手 log「W22 佔領成功！」並通知（W22）

注意：同一時間只有一個進攻方（別的國家在打時要等 5 秒沒人點才能接手）；佔領後該國有保護期不能馬上再打；目標國是投票選出來的。

## 六、常見問題

- **按了沒反應**：確認國家面板有打開（按「我的國家」）；或看是否「不是目標」
- **配額顯示 0**：等補充（倒數顯示在配額列），時間到會自動繼續
- **目標受保護**：剛被佔領/解放的國家有保護期，助手會自動換下一個
- **出現 Turnstile 驗證**：助手自動暫停，人工通過後自動繼續
- **出現「達每小時上限 150，已停止」**：那是 U4 守衛（模擬遊戲規則）。達到後進入封鎖期（W19）：小時上限等到整點、日上限等到隔天 0 點才自動恢復，期間不會被自主監看重啟；想立刻解除請按「重置」（P1）。若數字明顯不合理（計入 > 送出），也按「重置」；v7.6 已修好計數並自動做過一次清理
- **改版失效**：log 會顯示「M13 無按鈕 60s → 暫停」或「U12 bundle 已變更」
- **多分頁**：P5 實例鎖會擋第二個分頁啟動（8 秒心跳）

## 七、事件（外星人入侵）

| 階段 | 助手行為 |
|---|---|
| 事件開始 | `button.chip.event.aliens` 出現 → 狀態列顯示「外星人模式 · 已打 N 次」 |
| 面板未開 | 自動點 `button.alien-pill`（👽 對抗外星人） |
| 面板已開 | 對 `button.ship`（點選母艦）送 `pointerdown`，隨機座標、依 cps 間隔 |
| 點數用完 | `.ab-mine` 顯示「剩餘 0 次點選」→ 停手（若勾了暫停，則回到一般點擊） |
| 事件結束 | 記 log「P18 外星人事件結束（共打 N 次）」並自動關面板 |

## 八、資料存放

`localStorage` 前綴 `c c h:`（含空格）：`stats`、`hourly`、`daily`、`hist`、`log`、`schema`、`inst`、`cps`、`autoJoin`…`alienMode`、`alienPause`、`src`（注入用原始碼）。

清掉全部設定：

```js
Object.keys(localStorage).filter(k => k.startsWith('c c h:')).forEach(k => localStorage.removeItem(k))
```

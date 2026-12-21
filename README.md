# claimcountry-helper

`https://claimcountry.world/`（Claim Your Country）網頁遊戲的**自動點擊助手**：userscript（Tampermonkey）＋ Chrome MV3 擴充兩用，目前版本 **v8.4**。

## 功能

| 分類 | 內容 |
|---|---|
| 核心 | `button.claim` 自動點擊（合成 `pointerdown`＋隨機座標／隨機間隔）、配額顯示（剩餘／上限／補充倒數） |
| 目標 | 自動切換目標（U6）、優先防守自己國家（N8）、多目標輪替（N9）、進攻模式（N10）、自動選下一國（U7）、目標國導向（P17） |
| 任務 | 自動加入求助（U8）、自動投票（U9）、每日聊天任務（M1）、自動申請同盟（M2）、盟友協助（M3）、自動同盟投票（N11） |
| 安全 | 人味休息（U13）、太快警告自動停 10 秒（U3）、Turnstile 偵測（N13）、斷線自動重載（N2）、每小時 150／每日 500 上限守衛（U4）、封禁偵測（P4） |
| 事件 | 外星人入侵模式（P18）：自動開面板、對母艦連點，可勾選「事件期間暫停一般點擊」 |
| 統計 | 每小時／每日進度條（M4）、每小時歷史長條圖（P15）、計入率統計、重置計數（P1） |
| 工具 | 診斷 dump（P14）、自測 8 項（P13）、備份下載（P9）、設定匯出／匯入（N6）、CSV 匯出（M10）、自訂快捷鍵（M11）、多語系（N14／P12）、亮暗主題（P11） |
| 工程 | 分頁實例鎖（P5）、Worker 計時器避開背景節流（P6）、單一 ticker（P7）、日誌持久化（P8）、路由偵測（P16）、版本檢查（P10） |

> 只監看 socket `c` 封包（`S.gameSent`），**不偽造** `seq`/`VP`，也不做多帳號並行（會破壞遊戲序列、且屬濫用）。

## 檔案

| 檔案 | 說明 |
|---|---|
| `cc-helper.user.js` | 主腳本（Tampermonkey / DevTools console 皆可） |
| `extension/` | Chrome 擴充（MV3，`manifest.json` + `content.js`，`world: MAIN`） |
| `tests/smoke-test.js` | 冒煙測試，16 項，貼進 console 可跑 |
| `docs/USAGE.md` | 使用教學（含手機安裝） |

## 安裝

- **Tampermonkey**：新增腳本 → 貼上 `cc-helper.user.js` 全文 → 開 `https://claimcountry.world/`
- **Chrome 擴充**：`chrome://extensions` → 開發人員模式 → 載入未封裝 → 選 `extension/`
  - 載入後**點工具列上的圖示**會直接開啟 `https://claimcountry.world/`（`background.js` 的 `chrome.action.onClicked`）
- **DevTools**：F12 → Console → 貼上腳本 → Enter
- **手機**：Kiwi Browser + Tampermonkey（詳見 `docs/USAGE.md`）

## 快捷鍵

| 鍵 | 功能 |
|---|---|
| `F4` | 開始／停止 |
| `F8` | 暫停／繼續 |
| `F9` | 切換「自動加入求助」 |

（可在面板「鍵」按鈕自訂）

## 設定儲存

全部存在 `localStorage`，key 前綴 `c c h:`（含空格）：`stats`、`hourly`、`daily`、`hist`、`log`、`inst`、`cps`、`autoJoin`、`alienMode`、`alienPause` … 等。

## 測試

```bash
node tests/smoke-test.js
```

## 注意

- 本工具模擬「人類點擊」以降低被反機器人機制標記的機率，但**不保證**不被封鎖；請自行評估風險。
- 每小時 150／每日 500 的守衛是照遊戲自身規則模擬的，不是官方限制。
- 遊戲改版（`button.claim`／`div.lrow`／`.alien-ov` 等選擇器變動）可能讓助手失效，屆時看 `診斷` 按鈕輸出。

## License

MIT

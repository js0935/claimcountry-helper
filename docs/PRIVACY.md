# 隱私政策 / Privacy Policy

**claimcountry-helper**（userscript 與 Chrome 擴充）不收集、不上傳、不儲存任何個人資料到我們的伺服器。

## 我們不收集什麼

- 不收集帳號、密碼、Cookie 或任何登入憑證
- 不收集瀏覽紀錄、個資、位置
- 沒有任何分析（analytics）或追蹤腳本
- 沒有伺服器端元件（本專案沒有後端）

## 本機儲存（只在你的瀏覽器）

助手使用 `localStorage`（key 前綴 `c c h:`）儲存：

| Key | 內容 |
|---|---|
| `stats` / `hourly` / `daily` / `hist` / `histMonths` | 點擊與計入次數統計 |
| `log` | 最近 60 條事件日誌 |
| `schema` | 設定格式版本 |
| `inst` | 分頁實例鎖心跳（8 秒內有效） |
| `cps` / `autoJoin` / … / `alienMode` / `alienPause` / `scoreMode` / `stealth` | 你的開關設定 |
| `webhook` / `schedule` | 你自行填寫的 Webhook URL 與排程時段 |
| `src` | 注入用的腳本原始碼（僅在使用自動化注入時寫入） |
| `alienHist` | 外星人入侵事件時間紀錄 |

Chrome 擴充的選項頁使用 `chrome.storage.local`（key `c c helperOptions`）儲存 Webhook 與設定 JSON。

## 網路連線

助手只會連線到：

1. `https://claimcountry.world/`（遊戲本身，必要的頁面與 WebSocket）
2. `https://raw.githubusercontent.com/`（**僅** 版本檢查 W10 與 Tampermonkey 自動更新 `@updateURL`；只讀取 `cc-helper.user.js` 的版本字串）
3. 你**自己填寫**的 Webhook URL（只有在按「鉤子」設定後、且觸發通知時才會 POST 事件文字）

## 權限（Chrome 擴充）

| 權限 | 用途 |
|---|---|
| `content_scripts` on `claimcountry.world` | 在遊戲頁面顯示面板與執行助手 |
| `contextMenus` | 圖示右鍵選單（開啟網站／GitHub） |
| `storage` | 選項頁儲存設定 |

沒有 `tabs`、`history`、`cookies`、`webRequest` 等權限。

## 聯絡

請開 GitHub Issue：https://github.com/js0935/claimcountry-helper/issues

_最後更新：2026-12-20_

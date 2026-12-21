# Greasy Fork 發佈步驟（選用）

Tampermonkey 沒有官方「上架」機制，是靠 `.user.js` 的 URL 安裝。
想讓別人**搜尋得到**，最主流的目錄是 **Greasy Fork**（https://greasyfork.org/）。

## 1. 發佈方式（二選一）

### A. 同步 GitHub（推薦，之後自動更新）
1. 用 GitHub 帳號登入 Greasy Fork
2. 右上角頭像 → **External scripts / 外部腳本** → 新增
3. 填 GitHub raw URL：
   ```
   https://raw.githubusercontent.com/js0935/claimcountry-helper/main/cc-helper.user.js
   ```
4. 之後每次 `release.mjs` 發版（`@version` 變），Greasy Fork 會自動同步

### B. 手動貼上
1. Greasy Fork → **Publish script / 發佈腳本**
2. 把 `cc-helper.user.js` 全文貼上（記得第一行是 `// ==UserScript==`）
3. 語言選「中文（繁體）」、分類選 `Utilities`／`Games`
4. 送出審核（通常幾分鐘）

## 2. 標頭 metadata 檢查（已具備）

| 欄位 | 目前值 |
|---|---|
| `@name` | Claim Your Country 點擊助手 |
| `@version` | 10.3（發版時自動 bump） |
| `@description` | 完整功能描述 |
| `@author` | js0935 |
| `@homepageURL` | https://github.com/js0935/claimcountry-helper |
| `@supportURL` | https://github.com/js0935/claimcountry-helper/issues |
| `@license` | MIT |
| `@icon` | extension/icon128.png（raw URL） |
| `@match` | `https://claimcountry.world/*`、`https://www.claimcountry.world/*` |
| `@updateURL` / `@downloadURL` | GitHub raw（Tampermonkey 自動更新） |
| `@grant` | none |
| `@run-at` | document-idle |

## 3. 發佈後（已完成）

- 腳本網址：https://greasyfork.org/zh-TW/scripts/612153
- README 徽章與安裝入口已指向 612153
- 作者頁：https://greasyfork.org/zh-TW/users/1674984-js0935

## 4. 保持同步（重要）

Greasy Fork 會把 `@updateURL` / `@downloadURL` 改寫成 `update.greasyfork.org/...`，所以：

| 你怎麼做 | 結果 |
|---|---|
| 手動貼上（目前） | Greasy Fork 停在貼上的版本；GitHub 更新後**不會**自動跟上 |
| **設定 External script 同步 GitHub raw**（推薦） | 每次 `release.mjs` bump `@version` → Greasy Fork 自動同步 |
| 手動更新 | Greasy Fork 腳本頁 → 編輯 → 貼上新版全文 → 存檔 |

設定方式：Greasy Fork → 頭像 → **External scripts／外部腳本** → 新增：
```
https://raw.githubusercontent.com/js0935/claimcountry-helper/main/cc-helper.user.js
```
（之後它會定期抓，看到 `@version` 變大就更新）

## 5. 關於 userscript.zone（Tampermonkey 內建搜尋）

- 它是**第三方爬蟲索引**（結果會標 `gf#<Greasy Fork ID>`、`gh#<repo>` 等來源），**沒有手動提交表單**
- 新腳本要等爬蟲收錄（通常幾小時～幾天；越多人安裝越快）
- 搜尋比對 **名稱與描述**：所以 v10.4 已補 `@name:en`（`Claim Your Country Auto Clicker`）與 `@description:en`（含 `claimcountry.world`、`auto clicker`、`claim helper`）
- 收錄後可搜：`claimcountry`、`Claim Your Country`、`點擊助手`、`claimcountry.world`

## 6. 注意

- Greasy Fork 會檢查腳本是否違反規則（例如惡意收集資料）；本專案不收集資料、只連遊戲站與 GitHub raw，應無問題
- 若被要求補 `@license` 或 `@homepageURL`，上面都已經有了
- 版本號要在 `src/00-header.js`（`@version`）、`src/01-i18n.js`（`const VERSION`）、`extension/manifest.json` 三處一致；用 `npm run build` 會驗證

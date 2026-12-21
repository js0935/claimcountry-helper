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

## 3. 發佈後

1. 拿到腳本網址 `https://greasyfork.org/zh-TW/scripts/<ID>`
2. 到 `README.md` 的「其他發佈／安裝入口」把 `YOUR_SCRIPT_ID` 換成實際 ID
3. 也可以在 GitHub repo 的 About 加上 Greasy Fork 連結

## 4. 注意

- Greasy Fork 會檢查腳本是否違反規則（例如惡意收集資料）；本專案不收集資料、只連遊戲站與 GitHub raw，應無問題
- 若被要求補 `@license` 或 `@homepageURL`，上面都已經有了
- 版本號要在 `src/00-header.js`（`@version`）、`src/01-i18n.js`（`const VERSION`）、`extension/manifest.json` 三處一致；用 `npm run build` 會驗證

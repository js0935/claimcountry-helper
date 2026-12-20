# Chrome Web Store 上架清單（Q27 / W14）

## 1. 打包

```powershell
Compress-Archive -Path extension\* -DestinationPath "$env:TEMP\claimcountry-helper-extension-vX.Y.zip" -Force
```

zip 內容應為：`manifest.json`、`content.js`、`bridge.js`、`background.js`、`popup.html`、`popup.js`、`options.html`、`options.js`、`icon16/48/128.png`、`_locales/zh_TW/messages.json`、`_locales/en/messages.json`。

## 2. 商店資訊

| 欄位 | 建議內容 |
|---|---|
| 名稱 | Claim Your Country 點擊助手 |
| 摘要（132 字內） | 自動點擊 + 配額顯示 + 自動切換目標 + 外星人模式 |
| 類別 | Productivity / Tools |
| 語言 | 中文（繁體）、English |
| 首頁 | https://js0935.github.io/claimcountry-helper/ |
| 隱私政策 | https://github.com/js0935/claimcountry-helper/blob/main/docs/PRIVACY.md |
| 支援 | https://github.com/js0935/claimcountry-helper/issues |

## 3. 權限說明（審核會看）

| 權限 | 說明文字 |
|---|---|
| `content_scripts` `https://claimcountry.world/*` | 在遊戲頁面顯示助手面板並執行自動點擊 |
| `contextMenus` | 圖示右鍵選單：開啟遊戲網站 / GitHub |
| `storage` | 選項頁儲存 Webhook 與設定 JSON |

## 4. 截圖（1280×800）

1. 遊戲頁面 + 助手面板（配額列、進度條）
2. 設定區（開關、外星人模式）
3. 統計（SVG 折線 + 統計表）
4. 擴充 options 頁
5. 圖示右鍵選單

## 5. 送審前檢查

- [ ] `node tests/static-check.js` 全 PASS
- [ ] `node tests/dom-test.js` 全 PASS
- [ ] 版本號三處一致（userscript `@version`、`VERSION`、`extension/manifest.json`）
- [ ] 隱私政策網址可開
- [ ] 上傳 zip（非資料夾）
- [ ] 說明中不要宣稱「不被偵測」等保證

## 6. 商店說明範本

> 在 Claim Your Country（claimcountry.world）遊戲中自動點擊「防守／解放」按鈕，並顯示配額、統計與事件狀態。
>
> 功能：自動切換目標、優先防守自己國家、多目標輪替、進攻模式、外星人入侵模式、人味休息、太快警告自動停、斷線自動重載、統計圖表、備份／匯出、多語系、Webhook 通知。
>
> 本擴充不會收集或上傳個人資料，所有設定只存在你的瀏覽器本機。

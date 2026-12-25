# claimcountry-helper

ブラウザゲーム **Claim Your Country**（`https://claimcountry.world/`）用の自動クリック支援ツールです。**Tampermonkey ユーザースクリプト** と **Chrome MV3 拡張** の両方で使えます。現在のバージョンは **v11.20**。
[![GitHub downloads](https://img.shields.io/github/downloads/js0935/claimcountry-helper/total)](https://github.com/js0935/claimcountry-helper/releases) [![Greasy Fork installs](https://img.shields.io/greasyfork/dt/612153)](https://greasyfork.org/zh-TW/scripts/612153) [![Greasy Fork installs/day](https://img.shields.io/greasyfork/dd/612153)](https://greasyfork.org/zh-TW/scripts/612153)

## デスクトップ版（Windows・ブラウザ不要）

**v11.3** から Electron のデスクトップ版（`app/`）があります。[最新リリース](https://github.com/js0935/claimcountry-helper/releases/latest) から `Claim Country Helper Setup x.y.z.exe` をダウンロードしてください。ゲームページを内蔵し、同じ `cc-helper.user.js` を注入するので、すべての機能がそのまま使えます。

- ウィンドウを閉じてもトレイに常駐／トレイ右クリックで 表示・開始/停止(F4)・防御のみ(F8)・プロファイル・ミニウィジェット・緊急停止・終了
- トレイのツールチップに実行状態／時間あたり回数／制圧度を表示（5 秒ごと更新）
- グローバルホットキー `F4` / `F8`（非表示でも有効）
- ミニウィジェット（常に最前面・ダブルクリックでメインウィンドウ）
- `electron-updater` による自動更新、Windows 起動時に開始（`--hidden`）、画面常時点灯、オフライン再試行ページ、ズーム、4 言語メニュー、ウィンドウ位置の記憶

詳細は [`docs/APP.md`](docs/APP.md)（中国語）を参照してください。

## 最近の追加（v10.7 – v11.8）

- **v10.7** 自分の国名を解析（N8 優先防御が有効に）
- **v10.8** 助け要請は JOIN ボタンだけを押す（SHARE を誤爆しない）
- **v10.9** 自動帰還防御、画面常時点灯
- **v11.0** 支援要請の自動化、Webhook キーワード絞り込み、成功率グラフ、ターゲット切替履歴、プリセット 5 種、エイリアン残り時間、Turnstile 警告、上限の動的配分、履歴 168 時間、長押しで防御のみ、ポップアップ拡充
- **v11.1** パネルの多言語化（en / ja / ko）
- **v11.2** バージョン確認を `GM_xmlhttpRequest` に変更（CSP エラー解消）
- **v11.3–v11.5** Electron デスクトップ版（インストーラー＋ポータブル、トレイ、スリープ防止、自動起動、自動更新）
- **v11.6** トレイのライブ状態、グローバルホットキー、自動更新、メニュー多言語、トレイアイコン、オフラインページ、ズーム、履歴折れ線、国名の許可/拒否リスト、Discord embed / ntfy 通知、ja/ko 補完、正規分布の検出回避、各国リスト、スマートスケジュール、イベントリプレイ、Playwright スモーク
- **v11.7** トレイから開始/停止・防御のみ切替、ミニウィジェット、複数プロファイル、日別集計、通知レベル、ウィンドウ位置記憶、統計拡充、CSV にイベント
- **v11.8** トレイのプロファイル切替、ウィジェット位置記憶＋ダブルクリックでメイン表示、緊急停止、ログ/診断に環境情報、翻訳の同期

## 主な機能

| 分類 | 内容 |
|---|---|
| 基本 | `button.claim` を合成 `pointerdown`（ランダム座標・間隔）でクリック、クォータ表示（残り／上限／回復カウントダウン） |
| ターゲット | 自動切替（U6）、自国優先（N8）、複数ターゲットローテーション（N9）、攻撃モード（N10）、次の国（U7）、ターゲット国へ移動（P17）、重み付き選択（Q28） |
| タスク | 自動参加（U8）、自動投票（U9）、毎日のチャット（M1）、同盟申請（M2）、同盟支援（M3）、同盟投票（N11） |
| 安全 | 人間らしい休憩（U13）、「速すぎ」警告で 10 秒停止（U3）、Turnstile 検出（N13）、切断で自動リロード（N2）、1 時間 150／1 日 500 の上限ガード（U4）、BAN 検出（P4） |
| イベント | エイリアン侵略モード（P18）：オーバーレイを開いて母艦をクリック、イベント中の通常クリック停止を選択可能 |
| 統計 | 時間／日のバー（M4）、時間別 SVG 折れ線（P15 / W11）、計上率、カウンタリセット（P1）、統計表（Q29） |
| ツール | 診断（P14）、セルフテスト 8 項目（P13）、バックアップ（P9）、設定の書き出し／読み込み（N6 / Q4 / W5）、CSV（M10）、ホットキー（M11）、多言語（N14 / P12 / Q20）、テーマ（P11） |
| その他 | タブインスタンスロック（P5）、Worker タイマー（P6）、単一ティッカー（P7）、ログ永続化（P8）、ルート監視（P16）、バージョン確認（P10）、タブ間同期（Q5）、クォータ予測（Q7）、失敗理由（Q8）、イベント通知（Q9）、Webhook（Q18）、時間帯スケジュール（Q23）、低刺激モード（W8） |

> socket の `c` パケットは**監視のみ**（`S.gameSent`）。`seq`/`VP` の偽造や複数アカウント並行は行いません。

> 📖 **詳細マニュアル（繁体字中国語）**: [`README.md`](README.md)

## インストール

- **Tampermonkey**：新規スクリプト → `cc-helper.user.js` を貼り付け → `https://claimcountry.world/` を開く
- **Chrome 拡張**：`chrome://extensions` → 開発者モード → パッケージ化されていない拡張を読み込む → `extension/` を選択
  - ツールバーアイコンをクリック → そのままゲームサイトが開く（popup は自動で閉じる）
  - アイコンの右クリック → サイトを開く／GitHub を開く
- **DevTools**：F12 → Console → スクリプトを貼り付けて Enter

## テスト

```bash
node tests/static-check.js   # 静的チェック（CI）
node tests/dom-test.js       # jsdom によるエンドツーエンド（tests/mock.html）
```

## ライセンス

MIT

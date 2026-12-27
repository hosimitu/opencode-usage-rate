# OpenCode Usage Rate

[![test](https://github.com/hosimitu/opencode-usage-rate/actions/workflows/test.yml/badge.svg)](https://github.com/hosimitu/opencode-usage-rate/actions/workflows/test.yml)

[English](README.md) | **日本語** | [简体中文](README_zh.md)

OpenCode Console の「モデル別の使用量」テーブルに、**消費率（月）** 列 ― 表示中の期間のコスト ÷ 月間上限 ― を 1 列追加する Chrome 拡張（Manifest V3）です。

| モデル | … | コスト | 消費率（月） |
| --- | --- | --- | --- |
| `glm-5.3` | … | `$1.22` | `0.61%` |
| `deepseek-v4.1-flash` | … | `$4.32` | `4.32%` |
| `gpt-6-luna` | … | `<$0.01` | `<0.07%` |
| 上限のないモデル | … | `$0.10` | `—` |

- 月間上限は **Go 購読ページ（`/console/<org>/go`）から自動取得**（初回は同梱の 34 モデル分の表を使用）
- UI 文言（列見出し・ツールチップ・ポップアップ）は **ブラウザの表示言語** に従う（英語・日本語・簡体字中国語を同梱。`_locales/en` が既定、`ja` / `zh_CN`。他言語は英語）
- プランはポップアップから **Go / Go Plus** を切替（即時反映・リロード不要）
- 権限は `storage` のみ。外部通信なし。Cookie・トークン・メールアドレスは読みません
- ビルド不要・依存ゼロ（Node はテストにのみ使用）

## インストール

1. このリポジトリを clone（または ZIP で取得）
2. `chrome://extensions` を開く → 右上「デベロッパーモード」を ON
3. 「パッケージ化されていない拡張機能を読み込む」→ このフォルダを選択
4. `https://opencode.ai/console/<org>/usage/me` を開く（要ログイン）

## 使い方

- 列見出しはブラウザの表示言語に従います: `消費率（月）`（日本語） / `Monthly rate`（英語） / `消费率（月）`（中国語）。表の最右に追加されます。
- **列の意味は常に「表示中の期間のコスト ÷ 月間上限」**。期間セレクタ（今日 / 今週 / 今月）を変えると値も変わります（分母は月間上限のまま）。
- 月間の進捗を見たいときは **「今月」** を選んでください。
- セルにマウスを乗せると月間上限と出所が出ます: `月間上限 $200（自動取得 2026/12/27）` ／ `（内蔵）`。
- 上限 ∞ のモデル、上限が引けないモデルは `—` を表示します（推測では埋めません）。
- ポップアップ（ツールバーの 🧩 → OpenCode Usage Rate）で Go / Go Plus を切替。上限データの取得日も表示します。

## 月間上限の自動同期

**Go 購読ページ `https://opencode.ai/console/<org>/go` を開くだけ** で、その場で「利用枠」表（34 行）を読み取り、`chrome.storage.local` に保存します。使用量ページは取得値を優先し、同梱の静的 `LIMITS` はフォールバックになります。

- 反映まで: Go ページを開いて 1〜2 秒 → 使用量ページを開き直す（または再表示）
- 60 日を過ぎた取得値は使いません（古い値での誤表示を防ぐため）
- 取得に失敗しても計算は同梱値で継続します

### うまく更新されないとき

1. ポップアップの表示を確認: 「内蔵」／「古い」→ Go 購読ページを開いて待つ
2. Go ページを `?ocr-debug=1` で開き、Console に `[OCR] harvested 34 models from Go page → storage.local` が出るか
3. 出ない → OpenCode 側の DOM が変わった可能性。`src/content.js` の `collectLimitRows()` / `pickPlanValue()` を実ページに合わせて修正
   - 手がかり: モデル名 `th[scope="row"] span[translate="no"]`、上限 `[data-slot="plan-value"][data-tier="go"|"go-plus"]`
   - 注意: 1 行に同じ `plan-value` が 2 組ある（推定リクエスト数と月間上限）。`$`/`∞` で始まる **末尾** の値を採る
4. それまでは同梱値で計算を継続（ポップアップが「内蔵」と示す）

### `—` が出る新モデルがあるとき

取得値にも `LIMITS` にもキーが無いだけです。使用量ページを `?ocr-debug=1` で開き `limit: null` の `model` を確認 → `src/limits.js` の `ALIASES` に `'<正規化後の slug>': '<キー>'` を追記 → 拡張を再読み込み。
（曖昧な自動マッチはしません。誤った % を出すより `—` のほうが安全なため）

### 同梱値も手で直すとき

`src/limits.js` の `LIMITS` を書き換える → `node --test`（モデル数が変わったら `test/limits.test.js` の「LIMITS は 34 モデル」も更新）→ `chrome://extensions` で拡張を再読み込み。

## 仕組み

```
src/rate.js     純粋計算: コスト文字列の解析 / 率 / 表示フォーマット
src/limits.js   上限表（34 モデル）・名前の正規化・ALIASES・取得値の解決
src/content.js  使用量ページでの列注入 + Go ページでの上限取得（MutationObserver）
popup/          Go / Go Plus 切替・取得日の表示
_locales/       UI 文言: en（既定）・ja・zh_CN
test/           node:test（68 件）。content.js は実ページで手動検証
```

- 検出はクラス名に依存しないヒューリスティック: ヘッダーに `モデル` と `コスト` を持つ `<table>` を探す。
- セルは `cloneNode(true)` してテキストだけ差し替え（ソート・ホバー・見た目を保つ）。
- SPA の再描画には `MutationObserver`（300ms デバウンス）で追従し、再注入しても重複しない。
- 上限の解決順は `ALIASES → 自動取得値 → 同梱 LIMITS → —`。

## プライバシー

- 読み取るのは **画面に表示されている表のテキスト**（モデル名・コスト・上限）だけ。外部への送信は一切ありません。
- 保存先は `chrome.storage.local` の `ocrLimits`（上限表のテキスト行）と、`chrome.storage.sync` の `plan`（`go` / `goPlus`）だけ。
- Cookie・セッション・API キー・メールアドレスは読まないし保存しません。

## 既知の制限

- 消費率の分母は「そのモデルだけを使った場合の月間上限」。Go は全モデル共通の利用枠を消費するため、実際の消費は各モデルの消費率の合計に近づきます。
- 月間上限のリセットは課金サイクル（例: 「2027年1月3日に更新」）で暦月と少しズレます。「今月」表示との組合せは近似値です。
- 上限データは DOM 取得のため OpenCode の UI 変更に弱い（同梱値のフォールバックあり）。
- 確認環境: Chrome / Manifest V3 / 2026-12-27 時点の OpenCode Console。

## 開発

```bash
node --test   # 68 tests / Node 20+（`node --test test/` は Node 24 で失敗するので引数なし）
```

デバッグ: 使用量ページの URL に `?ocr-debug=1` を付ける（または DevTools で `localStorage.setItem('ocr-debug','1')`）と、Console に `[OCR] plan=go harvested=34 injected=8` と行ごとの表（model / costText / cost / limit / rate）が出ます。

`fixtures/` は取得した DOM キャプチャのローカル置き場で `.gitignore` 済みです（org ID 等を含む場合があるためコミットしない）。

## ライセンス

[MIT](LICENSE)

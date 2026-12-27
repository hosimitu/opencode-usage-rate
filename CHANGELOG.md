# Changelog

## Unreleased (docs)

### Added
- `README_zh.md`（简体中文版の README）と 3 言語の相互リンク（README.md / README_jp.md / README_zh.md）

## 0.3.1 — 2026-12-27

### Added
- 中国語（簡体字）ロケール `_locales/zh_CN` を追加（列見出し `消费率（月）` など）
- `test/i18n.test.js` を全ロケール走査に拡張（キー集合・`__MSG__` 参照・プレースホルダを 3 言語で検証）

## 0.3.0 — 2026-12-27

### Added
- ブラウザ言語に追従する i18n: `_locales/en`（既定）と `_locales/ja`。列見出し（`Monthly rate` / `消費率（月）`）、ツールチップ、ポップアップ、拡張の説明を翻訳
- テスト: `test/i18n.test.js`（キー集合の一致・`__MSG__` 参照先・プレースホルダ定義の検証）

### Changed
- 日付表示を固定 `ja-JP` からブラウザのロケール（`toLocaleDateString()`）に変更

## 0.2.0 — 2026-12-27

### Added
- 月間上限の自動同期: Go 購読ページ（`/console/<org>/go`）の「利用枠」表を読み取り `chrome.storage.local` に保存し、使用量ページの消費率に反映（同梱の静的 `LIMITS` はフォールバック）
- ポップアップに上限データの取得日を表示
- 消費率セルのツールチップに上限の出所（`自動取得 YYYY/MM/DD` / `内蔵`）を表示
- `?ocr-debug=1` のデバッグ出力に `harvested=N` を追加

### Changed
- `<$0.01` のような上限表記のコストは `<$0.07%` と `<` 付きで表示
- 注入セルから `data-col` を除去（元セルとの重複セレクタを回避）

### Tests
- 60 tests（`node --test`）

## 0.1.0 — 2026-12-27

- 初回実装: 使用量ページのモデル別テーブル右端に「消費率（月）」列を追加
- 34 モデルの月間上限表（Go / Go Plus）、名前の正規化と `ALIASES`
- ポップアップで Go / Go Plus を切替（`chrome.storage.sync`）

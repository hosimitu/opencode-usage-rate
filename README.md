# OpenCode Usage Rate（Chrome 拡張 / MV3）

OpenCode Console の使用量ページ（モデル別使用量テーブル）の「コスト」列の右隣に、**消費率（月）** = その月の消費コスト ÷ 月間上限 を % で表示する列を 1 列追加する拡張。

- 例: `glm-5.3` のコストが `$1.22` なら、Go の月間上限 $200 に対して `0.61%`
- 上限なし（∞）のモデルや、上限が引けない未知モデルは `—`

## インストール

1. `chrome://extensions` を開く → 右上「デベロッパーモード」を ON
2. 「パッケージ化されていない拡張機能を読み込む」→ このフォルダ（`opencode-usage-rate`）を選ぶ
3. 使用量ページ（`https://opencode.ai/console/.../usage/me`）を開く

## 使い方

- 列見出しは `消費率（月）`。表の最右に追加される。
- プランは既定で **Go**。ツールバーの拡張アイコンから **Go Plus** に切り替えられる（即時反映、リロード不要）。
- **表示期間が「今月」のときだけ正しい。** 期間セレクタを「今日」「過去 7 日」などに変えるとコスト値がその期間の合計になるため、月間上限と比較できない。**「今月」に戻して見る**こと。
- 各セルのツールチップに、そのモデルの月間上限（例: `月間上限 $200`）が出る。数値が変だと思ったらここで上限を確認できる。

## 月間上限の更新手順

1. https://opencode.ai/ja/console/go の「利用できるモデル」表を開く
2. `src/limits.js` の `LIMITS` を更新（キーは小文字・ハイフンは空白・注記「新着」等は書かない）
3. `node --test test/` が通ることを確認（件数が変わったら `test/limits.test.js` の 34 も更新）
4. `chrome://extensions` でこの拡張の「再読み込み」

## 校正（表示名の別名）

使用量ページのモデル名が公開表の名前と一致しない場合は `src/limits.js` の `ALIASES` に追記する。

1. 使用量ページの URL 末尾に `?ocr-debug=1` を付けて開く（または DevTools で `localStorage.setItem('ocr-debug','1')` → リロード）
2. Console に `[OCR] plan=go injected=N` と表（model / costText / cost / limit / rate）が出る
3. `limit: null` の行があれば、その `model` の文字列（正規化後）→ `LIMITS` のキー を `ALIASES` に追加
4. `node --test test/` → 拡張を再読み込み

既知の別名:

| 使用量ページの表示 | LIMITS のキー | 月間上限（Go） |
| --- | --- | --- |
| `deepseek-v4.1-flash` | `deepseek v4.1 flash 1214` | $100（仮定: 非 Fast 版） |

## 注意

- 月間上限は「そのモデルだけを使った場合の月間値」。Go は全モデル共通の利用枠を消費するため、実際の合計消費は各モデルの消費率の合計に近づく。
- コストは USD 表示を前提に計算する。
- `fixtures/` は取得した DOM キャプチャの置き場（`.gitignore` 済み・非公開）。org ID を含む場合があるのでコミットしない。

## テスト

```bash
node --test
# tests 34 / pass 34 / fail 0
# 注: `node --test test/` は Node 24 で MODULE_NOT_FOUND になるため、引数なし（既定の glob）で実行する
```

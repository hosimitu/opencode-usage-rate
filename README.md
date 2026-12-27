# OpenCode Usage Rate

[![test](https://github.com/hosimitu/opencode-usage-rate/actions/workflows/test.yml/badge.svg)](https://github.com/hosimitu/opencode-usage-rate/actions/workflows/test.yml)

**English** | [日本語](README_jp.md) | [简体中文](README_zh.md)

A Chrome extension (Manifest V3) that adds one column, **Monthly usage rate**, to the "Usage by model" table in the OpenCode Console — the cost for the displayed period divided by the monthly limit.

| Model | … | Cost | Monthly rate |
| --- | --- | --- | --- |
| `glm-5.3` | … | `$1.22` | `0.61%` |
| `deepseek-v4.1-flash` | … | `$4.32` | `4.32%` |
| `gpt-6-luna` | … | `<$0.01` | `<0.07%` |
| a model with no limit | … | `$0.10` | `—` |

- Monthly limits are fetched **automatically from your Go subscription page** (`/console/<org>/go`), with a bundled table of 34 models as fallback
- UI strings (column header, tooltips, popup) follow your **browser language** — English, Japanese, and Simplified Chinese are bundled (`_locales/en`, `_locales/ja`, `_locales/zh_CN`); other languages fall back to English
- Switch **Go / Go Plus** from the popup (applied instantly, no reload)
- Needs only the `storage` permission. No network requests. Does not read cookies, tokens, or email addresses
- No build step, zero dependencies (Node is used for tests only)

## Install

1. Clone this repository (or download the ZIP)
2. Open `chrome://extensions` → turn **Developer mode** on
3. Click **Load unpacked** → select this folder
4. Open `https://opencode.ai/console/<org>/usage/me` (signed in)

## Usage

- The column header follows the browser language: `Monthly rate` (English) / `消費率（月）` (Japanese), inserted at the far right of the table.
- **The column always means "cost for the displayed period ÷ monthly limit".** Changing the period selector (Today / This week / This month) changes the value; the denominator stays the monthly limit.
- Choose **This month** (`今月`) to track monthly progress.
- Hover a cell to see the monthly limit and where it came from: `Monthly limit $200 (auto-fetched 12/27/2026)` / `(bundled)` (Japanese: `月間上限 $200（自動取得 2026/12/27）` / `（内蔵）`).
- Models with an unlimited quota (`∞`) or unknown limit show `—` (limits are never guessed).
- The popup (toolbar 🧩 → OpenCode Usage Rate) switches Go / Go Plus and shows the date the limit data was fetched.

## Automatic limit sync

**Just open the Go subscription page `https://opencode.ai/console/<org>/go`** — the extension reads the "利用枠" table (34 rows) and stores it in `chrome.storage.local`. The usage page prefers the fetched values; the bundled `LIMITS` remains the fallback.

- Applied in 1–2 seconds after opening the Go page → reopen/refresh the usage page
- Fetched data older than 60 days is ignored (to avoid showing stale numbers)
- If fetching fails, calculation continues with the bundled values

### If the limits do not update

1. Check the popup: if it says "内蔵" (bundled) or "古い" (stale), open the Go subscription page and wait
2. Open the Go page with `?ocr-debug=1` and check the console for `[OCR] harvested 34 models from Go page → storage.local`
3. Nothing printed → OpenCode may have changed its DOM. Fix `collectLimitRows()` / `pickPlanValue()` in `src/content.js`
   - hints: model name `th[scope="row"] span[translate="no"]`, limit `[data-slot="plan-value"][data-tier="go"|"go-plus"]`
   - note: each row has two `plan-value` pairs (estimated requests and monthly limit). Take the **last** value starting with `$` or `∞`
4. Until then, calculation continues with the bundled values (the popup keeps saying "内蔵")

### When a new model shows `—`

It simply has no key in the fetched data or `LIMITS`. Open the usage page with `?ocr-debug=1`, find the row with `limit: null`, and add `'<normalized slug>': '<key>'` to `ALIASES` in `src/limits.js` → reload the extension.
(There is no fuzzy auto-matching on purpose: `—` is safer than a wrong percent.)

### Editing the bundled values by hand

Edit `LIMITS` in `src/limits.js` → run `node --test` (if the model count changed, update "LIMITS は 34 モデル" in `test/limits.test.js`) → reload the extension in `chrome://extensions`.

## How it works

```
src/rate.js     Pure math: cost string parsing / rate / formatting
src/limits.js   Limit table (34 models), name normalization, ALIASES, limit resolution
src/content.js  Column injection on the usage page + limit harvesting on the Go page (MutationObserver)
popup/          Go / Go Plus switch and fetched-date display
_locales/       UI strings: en (default), ja, zh_CN
test/           node:test (68 tests). content.js is verified manually on the real pages
```

- Detection is a class-name-agnostic heuristic: look for a `<table>` whose header row has the model (`モデル`) and cost (`コスト`) columns.
- Cells are cloned with `cloneNode(true)` and only the text is replaced (keeps sorting, hover, and styling intact).
- SPA re-renders are followed by a `MutationObserver` (300 ms debounce); re-injection never duplicates cells.
- Limit resolution order: `ALIASES → fetched values → bundled LIMITS → —`.

## Privacy

- The extension reads **only the text of tables displayed on screen** (model names, costs, limits). Nothing is sent anywhere.
- Stored data: `ocrLimits` in `chrome.storage.local` (raw limit table rows) and `plan` in `chrome.storage.sync` (`go` / `goPlus`).
- Cookies, sessions, API keys, and email addresses are never read or stored.

## Known limitations

- The denominator is the monthly limit "if you used only that model". Go shares one quota across all models, so the actual total spend approaches the sum of the per-model rates.
- The monthly quota resets on the billing cycle (e.g. "updates on January 3, 2027"), which drifts slightly from the calendar month. Combine with "This month" as an approximation.
- Limit data comes from the DOM, so OpenCode UI changes can break harvesting (bundled values remain as fallback).
- Verified on: Chrome / Manifest V3 / OpenCode Console as of 2026-12-27.

## Development

```bash
node --test   # 68 tests / Node 20+ (do not pass a directory arg: `node --test test/` fails on Node 24)
```

Debug: append `?ocr-debug=1` to the usage page URL (or run `localStorage.setItem('ocr-debug','1')` in DevTools) to see `[OCR] plan=go harvested=34 injected=8` and a per-row table (model / costText / cost / limit / rate) in the console.

`fixtures/` is a local place for captured pages and is gitignored (captures may contain org IDs; do not commit them).

## License

[MIT](LICENSE)

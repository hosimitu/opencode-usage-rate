# OpenCode Usage Rate

[![test](https://github.com/hosimitu/opencode-usage-rate/actions/workflows/test.yml/badge.svg)](https://github.com/hosimitu/opencode-usage-rate/actions/workflows/test.yml)

[English](README.md) | [日本語](README_jp.md) | **简体中文**

一个 Chrome 扩展（Manifest V3），为 OpenCode Console 的「按模型使用量」表格新增一列：**消费率（月）** —— 显示期间的消费 ÷ 月度上限。

| 模型 | … | 消费 | 消费率（月） |
| --- | --- | --- | --- |
| `glm-5.3` | … | `$1.22` | `0.61%` |
| `deepseek-v4.1-flash` | … | `$4.32` | `4.32%` |
| `gpt-6-luna` | … | `<$0.01` | `<0.07%` |
| 无上限的模型 | … | `$0.10` | `—` |

- 月度上限 **自动从 Go 订阅页面（`/console/<org>/go`）获取**（首次使用内置的 34 个模型表）
- UI 文案（列标题、提示框、弹窗）跟随**浏览器界面语言**（内置英文、日文、简体中文；`_locales/en` 为默认，`ja` / `zh_CN`；其他语言回退到英文）
- 在弹窗中切换 **Go / Go Plus**（立即生效，无需刷新）
- 仅需 `storage` 权限。不发起任何网络请求。不读取 Cookie、令牌或邮箱地址
- 无需构建、零依赖（Node 仅用于测试）

## 安装

1. 克隆本仓库（或下载 ZIP）
2. 打开 `chrome://extensions` → 开启右上角「开发者模式」
3. 点击「加载已解压的扩展程序」→ 选择本文件夹
4. 打开 `https://opencode.ai/console/<org>/usage/me`（需登录）

## 用法

- 列标题跟随浏览器语言：英文 `Monthly rate` / 日文 `消費率（月）` / 中文 `消费率（月）`，插入在表格最右侧。
- **该列的含义始终是「显示期间的消费 ÷ 月度上限」。** 切换期间选择器（今日 / 本周 / 本月）时数值也会变化（分母仍为月度上限）。
- 要查看月度进度，请选择**「本月」**（今月）。
- 将鼠标悬停在单元格上可查看月度上限及其来源：`月度上限 $200（自动获取 2026/12/27）` / `（内置）`（英文：`Monthly limit $200 (auto-fetched 12/27/2026)` / `(bundled)`）。
- 无上限（∞）或无法确定上限的模型显示 `—`（不会猜测）。
- 弹窗（工具栏 🧩 → OpenCode Usage Rate）可切换 Go / Go Plus，并显示上限数据的获取日期。

## 自动同步月度上限

**只需打开 Go 订阅页面 `https://opencode.ai/console/<org>/go`** —— 扩展会读取「利用枠」表（34 行）并保存到 `chrome.storage.local`。使用量页面优先使用获取值，内置的 `LIMITS` 作为后备。

- 打开 Go 页面后 1〜2 秒生效 → 重新打开/刷新使用量页面
- 超过 60 天的数据不使用（避免显示过期数值）
- 获取失败时仍使用内置值继续计算

### 无法更新时

1. 检查弹窗显示：若为「内蔵」（内置）或「古い」（过期）→ 打开 Go 订阅页面等待
2. 带 `?ocr-debug=1` 打开 Go 页面，确认 Console 是否输出 `[OCR] harvested 34 models from Go page → storage.local`
3. 没有输出 → OpenCode 端的 DOM 可能已变化。修改 `src/content.js` 的 `collectLimitRows()` / `pickPlanValue()`
   - 线索：模型名 `th[scope="row"] span[translate="no"]`、上限 `[data-slot="plan-value"][data-tier="go"|"go-plus"]`
   - 注意：每行有两组 `plan-value`（预计请求数与月度上限）。取以 `$` / `∞` 开头的**最后**一个值
4. 在此之前使用内置值继续计算（弹窗显示「内蔵」）

### 新模型显示 `—` 时

只是获取的数据和 `LIMITS` 里都没有对应的键。带 `?ocr-debug=1` 打开使用量页面，找到 `limit: null` 的 `model` → 在 `src/limits.js` 的 `ALIASES` 中添加 `'<规范化后的 slug>': '<键>'` → 重新加载扩展。
（有意不做模糊自动匹配：`—` 比错误的百分比更安全）

### 手动修改内置值时

修改 `src/limits.js` 的 `LIMITS` → 运行 `node --test`（模型数量变化时更新 `test/limits.test.js` 的「LIMITS は 34 モデル」）→ 在 `chrome://extensions` 中重新加载扩展。

## 工作原理

```
src/rate.js     纯计算：消费字符串解析 / 比率 / 显示格式
src/limits.js   上限表（34 个模型）、名称规范化、ALIASES、获取值解析
src/content.js  使用量页面的列插入 + Go 页面的上限获取（MutationObserver）
popup/          Go / Go Plus 切换与获取日期显示
_locales/       UI 文案：en（默认）、ja、zh_CN
test/           node:test（68 个测试）。content.js 在真实页面手动验证
```

- 检测不依赖类名：查找表头同时包含 `モデル` 和 `コスト` 的 `<table>`。
- 单元格用 `cloneNode(true)` 克隆后仅替换文本（保留排序、悬停和样式）。
- 用 `MutationObserver`（300ms 防抖）跟随 SPA 重绘，重复注入不会产生重复列。
- 上限解析顺序：`ALIASES → 获取值 → 内置 LIMITS → —`。

## 隐私

- 只读取**画面上显示的表格文本**（模型名、消费、上限）。不向任何地方发送。
- 保存的数据仅为：`chrome.storage.local` 的 `ocrLimits`（上限表的原始文本行）、`chrome.storage.sync` 的 `plan`（`go` / `goPlus`）。
- 从不读取或保存 Cookie、会话、API 密钥、邮箱地址。

## 已知限制

- 分母是「仅使用该模型时的月度上限」。Go 的所有模型共享同一配额，因此实际总消耗接近各模型消费率之和。
- 月度上限按计费周期重置（例如「2027年1月3日更新」），与自然月略有偏差。与「本月」组合使用时是近似值。
- 上限数据来自 DOM，OpenCode 的 UI 变更可能使其失效（有内置值作为后备）。
- 验证环境：Chrome / Manifest V3 / 截至 2026-12-27 的 OpenCode Console。

## 开发

```bash
node --test   # 68 个测试 / Node 20+（不要传入目录参数：`node --test test/` 在 Node 24 会失败）
```

调试：在使用量页面 URL 后加 `?ocr-debug=1`（或在 DevTools 执行 `localStorage.setItem('ocr-debug','1')`），Console 会输出 `[OCR] plan=go harvested=34 injected=8` 和逐行表格（model / costText / cost / limit / rate）。

`fixtures/` 是本地保存抓取页面的目录，已加入 `.gitignore`（可能包含 org ID 等，请勿提交）。

## 许可证

[MIT](LICENSE)

'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  LIMITS, normalizeModel, limitFor, parseLimitValue, parseLimitRows, resolveLimit
} = require('../src/limits.js');

test('LIMITS は 34 モデル', () => assert.equal(Object.keys(LIMITS).length, 34));
test('GLM-5.3 は Go $200 / Go Plus $400', () => {
  assert.equal(limitFor('GLM-5.3', 'go'), 200);
  assert.equal(limitFor('GLM-5.3', 'goPlus'), 400);
});
test('大文字小文字を無視する', () => assert.equal(limitFor('glm-5.3', 'go'), 200));
test('注記（新着 / 一部リージョンのみ / 期間限定）を除去する', () => {
  assert.equal(limitFor('SubQ Savant 1.5新着', 'go'), 30);
  assert.equal(limitFor('Grok 4.7一部リージョンのみ', 'go'), 15);
  assert.equal(limitFor('Beam Contributor一部リージョンのみ期間限定', 'go'), Infinity);
});
test('プロバイダ接頭辞を除去する', () => assert.equal(limitFor('zai/GLM-5.3-Flash', 'go'), 60));
test('ハイフンと空白の揺れを吸収する', () => assert.equal(limitFor('DeepSeek-V4.1-Flash-1214', 'go'), 100));
test('Fast と Flash を混同しない', () => {
  assert.equal(limitFor('GLM-5.3 Fast', 'go'), 20);
  assert.equal(limitFor('GLM-5.3-Flash', 'go'), 60);
});
test('1214 と 1214 Fast を混同しない', () => {
  assert.equal(limitFor('DeepSeek V4.1 Flash 1214', 'go'), 100);
  assert.equal(limitFor('DeepSeek V4.1 Flash 1214 Fast', 'go'), 20);
});
test('未知のモデルは null', () => assert.equal(limitFor('GPT-9 Turbo', 'go'), null));
test('空文字は null', () => assert.equal(limitFor('', 'go'), null));
test('プロトタイプ由来のキーは null', () => assert.equal(limitFor('constructor', 'go'), null));

// 2026-12-27 実ページのキャプチャ（fixtures/usage-capture.json）からの実名
test('実名: glm-5.3 → Go $200', () => assert.equal(limitFor('glm-5.3', 'go'), 200));
test('実名: minimax-m4 → Go $15', () => assert.equal(limitFor('minimax-m4', 'go'), 15));
test('実名: deepseek-v4.1-flash → ALIASES 経由で Go $100', () =>
  assert.equal(limitFor('deepseek-v4.1-flash', 'go'), 100));

// 2026-12-27 の実画面（8 行）で判明した残り 5 スラグ
test('実名: deepseek-v4-pro → Go $15', () => assert.equal(limitFor('deepseek-v4-pro', 'go'), 15));
test('実名: gemini-4-argon → Go $15', () => assert.equal(limitFor('gemini-4-argon', 'go'), 15));
test('実名: hy4 → Go $60', () => assert.equal(limitFor('hy4', 'go'), 60));
test('実名: kimi-k3.1-pro → Go $60', () => assert.equal(limitFor('kimi-k3.1-pro', 'go'), 60));
test('実名: gpt-6-luna → Go $15', () => assert.equal(limitFor('gpt-6-luna', 'go'), 15));

// ---- 自動上限同期（2026-12-27 Go 購読ページの実データ 34 行） ----
const GO_PAGE_ROWS = [
  { name: 'Kimi K3', go: '$15', goPlus: '$60' },
  { name: 'GLM-5.3 Fast', go: '$20', goPlus: '$80' },
  { name: 'Kimi K3.1 Pro Fast', go: '$20', goPlus: '$80' },
  { name: 'Gemini 4 Argon', go: '$15', goPlus: '$60' },
  { name: 'Qwen3.8 Max', go: '$15', goPlus: '$60' },
  { name: 'Grok 4.7', go: '$15', goPlus: '$60' },
  { name: 'GLM-5.4', go: '$15', goPlus: '$60' },
  { name: 'Step 5', go: '$15', goPlus: '$60' },
  { name: 'Qwen4 Max', go: '$15', goPlus: '$60' },
  { name: 'Kimi K3.1 Pro', go: '$60', goPlus: '$120' },
  { name: 'MiniMax M4', go: '$15', goPlus: '$60' },
  { name: 'DeepSeek V4 Pro', go: '$15', goPlus: '$60' },
  { name: 'GPT-5.6 Luna', go: '$15', goPlus: '$60' },
  { name: 'GLM-5.3', go: '$200', goPlus: '$400' },
  { name: 'Kimi K3.2 Flash', go: '$15', goPlus: '$60' },
  { name: 'Hy4', go: '$60', goPlus: '$240' },
  { name: 'MiniMax-M3', go: '$60', goPlus: '$180' },
  { name: 'MiMo-V2.6-Pro', go: '$15', goPlus: '$60' },
  { name: 'Claude Haiku 5.5', go: '$15', goPlus: '$60' },
  { name: 'MiniMax M3.1 Flash', go: '$20', goPlus: '$80' },
  { name: 'GPT-6 Luna', go: '$15', goPlus: '$60' },
  { name: 'DeepSeek V4.1 Flash 1214 Fast', go: '$20', goPlus: '$80' },
  { name: 'Qwen3.7 Plus', go: '$60', goPlus: '$180' },
  { name: 'Qwen3.8 Flash', go: '$30', goPlus: '$90' },
  { name: 'GLM-5.3-Flash', go: '$60', goPlus: '$180' },
  { name: 'SubQ Savant 1.4', go: '$30', goPlus: '$120' },
  { name: 'SubQ Savant 1.5', go: '$30', goPlus: '$120' },
  { name: 'LongCat-2.5', go: '$60', goPlus: '$240' },
  { name: 'MiMo-V2.6-Flash', go: '$60', goPlus: '$120' },
  { name: 'Muse Ember 1.1', go: '$60', goPlus: '$240' },
  { name: 'DeepSeek V4.1 Flash 1214', go: '$100', goPlus: '$200' },
  { name: 'Hy4.1 flash', go: '$100', goPlus: '$200' },
  { name: 'Beam Contributor', go: '∞', goPlus: '∞' },
  { name: 'Iceman Contributor Free', go: '∞', goPlus: '∞' }
];

test('parseLimitValue: $15 → 15', () => assert.equal(parseLimitValue('$15'), 15));
test('parseLimitValue: $1,200 → 1200', () => assert.equal(parseLimitValue('$1,200'), 1200));
test('parseLimitValue: ∞ → Infinity', () => assert.equal(parseLimitValue('∞'), Infinity));
test('parseLimitValue: – → null', () => assert.equal(parseLimitValue('–'), null));
test('parseLimitValue: null → null', () => assert.equal(parseLimitValue(null), null));

test('parseLimitRows: 実データ 34 行 → 34 キー', () =>
  assert.equal(Object.keys(parseLimitRows(GO_PAGE_ROWS)).length, 34));
test('parseLimitRows: GLM-5.3 → go 200 / goPlus 400', () => {
  const m = parseLimitRows(GO_PAGE_ROWS);
  assert.equal(m['glm 5.3'].go, 200);
  assert.equal(m['glm 5.3'].goPlus, 400);
});
test('parseLimitRows: ∞ 行は Infinity（2 行とも）', () => {
  const m = parseLimitRows(GO_PAGE_ROWS);
  assert.equal(m['beam contributor'].go, Infinity);
  assert.equal(m['iceman contributor free'].goPlus, Infinity);
});
test('parseLimitRows: 不正行・空行は無視', () => {
  const m = parseLimitRows([{ name: '', go: '$15', goPlus: '$60' }, { name: 'X', go: '–', goPlus: '–' }, null, {}]);
  assert.equal(Object.keys(m).length, 0);
});
test('parseLimitRows: 片側欠落は他方で埋める', () => {
  const m = parseLimitRows([{ name: 'X', go: '$15', goPlus: '–' }]);
  assert.equal(m.x.go, 15);
  assert.equal(m.x.goPlus, 15);
});
test('parseLimitRows: 配列でない入力は空', () => assert.deepEqual(parseLimitRows(null), {}));

test('resolveLimit: harvested が静的より優先（go / goPlus）', () => {
  const h = { 'glm 5.3': { go: 250, goPlus: 500 } };
  assert.equal(resolveLimit('glm-5.3', 'go', h), 250);
  assert.equal(resolveLimit('glm-5.3', 'goPlus', h), 500);
});
test('resolveLimit: harvested なし → 静的 LIMITS', () =>
  assert.equal(resolveLimit('glm-5.3', 'go', null), 200));
test('resolveLimit: 実スラッグ deepseek-v4.1-flash → ALIASES 経由で $100', () =>
  assert.equal(resolveLimit('deepseek-v4.1-flash', 'go', parseLimitRows(GO_PAGE_ROWS)), 100));
test('resolveLimit: harvested の ∞ → Infinity', () =>
  assert.equal(resolveLimit('beam contributor', 'go', parseLimitRows(GO_PAGE_ROWS)), Infinity));
test('resolveLimit: 未知モデル → null（推測しない）', () =>
  assert.equal(resolveLimit('gpt-9-turbo', 'go', parseLimitRows(GO_PAGE_ROWS)), null));
test('resolveLimit: harvested にだけある新モデル → 取得値', () =>
  assert.equal(resolveLimit('new-model-9', 'go', { 'new model 9': { go: 25, goPlus: 80 } }), 25));

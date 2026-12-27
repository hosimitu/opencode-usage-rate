'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { LIMITS, normalizeModel, limitFor } = require('../src/limits.js');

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

'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseCost, computeRate, formatPercent, formatRateText } = require('../src/rate.js');

test('parseCost: "$0.69" → 0.69', () => assert.equal(parseCost('$0.69'), 0.69));
test('parseCost: "$1,234.56" → 1234.56', () => assert.equal(parseCost('$1,234.56'), 1234.56));
test('parseCost: "$ 0.69" → 0.69', () => assert.equal(parseCost('$ 0.69'), 0.69));
test('parseCost: "0.69 USD" → 0.69', () => assert.equal(parseCost('0.69 USD'), 0.69));
test('parseCost: "—" → null', () => assert.equal(parseCost('—'), null));
test('parseCost: "" → null', () => assert.equal(parseCost(''), null));
test('parseCost: null → null', () => assert.equal(parseCost(null), null));

test('computeRate: 0.69 / 200 → 0.00345', () => assert.equal(computeRate(0.69, 200), 0.69 / 200));
test('computeRate: 上限 Infinity → null', () => assert.equal(computeRate(0.69, Infinity), null));
test('computeRate: 上限 0 → null', () => assert.equal(computeRate(0.69, 0), null));
test('computeRate: cost null → null', () => assert.equal(computeRate(null, 200), null));

test('formatPercent: GLM-5.3 $0.69 / $200 → 0.35%', () =>
  assert.equal(formatPercent(computeRate(0.69, 200)), '0.35%'));
test('formatPercent: Go Plus $0.69 / $400 → 0.17%', () =>
  assert.equal(formatPercent(computeRate(0.69, 400)), '0.17%'));
test('formatPercent: 12.5 / 15 → 83.33%', () =>
  assert.equal(formatPercent(computeRate(12.5, 15)), '83.33%'));
test('formatPercent: 0 / 200 → 0.00%', () =>
  assert.equal(formatPercent(computeRate(0, 200)), '0.00%'));
test('formatPercent: 微小値 0.004 / 200 → <0.01%', () =>
  assert.equal(formatPercent(computeRate(0.004, 200)), '<0.01%'));
test('formatPercent: null → —', () => assert.equal(formatPercent(null), '—'));

// 2026-12-27 実ページのキャプチャ（fixtures/usage-capture.json）からの実データ
test('実データ: glm-5.3 $1.22 / $200 → 0.61%', () =>
  assert.equal(formatPercent(computeRate(parseCost('$1.22'), 200)), '0.61%'));
test('実データ: minimax-m4 $0.31 / $15 → 2.07%', () =>
  assert.equal(formatPercent(computeRate(parseCost('$0.31'), 15)), '2.07%'));
test('実データ: deepseek-v4.1-flash $4.27 / $100 → 4.27%', () =>
  assert.equal(formatPercent(computeRate(parseCost('$4.27'), 100)), '4.27%'));

// formatRateText: コスト表記が上限値 "<$0.01" のときは率にも "<" を付ける
test('formatRateText: $1.22 / $200 → 0.61%', () =>
  assert.equal(formatRateText('$1.22', 1.22, 200), '0.61%'));
test('formatRateText: <$0.01 / $15 → <0.07%', () =>
  assert.equal(formatRateText('<$0.01', 0.01, 15), '<0.07%'));
test('formatRateText: 上限不明なら —（< を付けない）', () =>
  assert.equal(formatRateText('<$0.01', 0.01, null), '—'));
test('formatRateText: 上限 ∞ なら —', () =>
  assert.equal(formatRateText('<$0.01', 0.01, Infinity), '—'));

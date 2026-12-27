'use strict';

/**
 * "$0.69" / "$1,234.56" / "$ 0.69" / "0.69 USD" → number。数値が無ければ null
 */
function parseCost(text) {
  if (typeof text !== 'string') return null;
  const m = text.replace(/\u00a0/g, ' ').match(/-?\d[\d,]*(?:\.\d+)?/);
  if (!m) return null;
  const n = Number(m[0].replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
}

/** 消費率（0〜1）。無効値・上限 0・上限 ∞ は null */
function computeRate(cost, limit) {
  if (!Number.isFinite(cost) || !Number.isFinite(limit) || limit <= 0) return null;
  return cost / limit;
}

/**
 * 0.00345 → "0.35%"。null → "—"。0 < pct < 0.01 → "<0.01%"。
 * 注意: pct.toFixed(2) は 0.345 を "0.34" にするので Math.round で半上げする。
 */
function formatPercent(rate) {
  if (rate === null || !Number.isFinite(rate)) return '—';
  const pct = rate * 100;
  if (pct > 0 && pct < 0.01) return '<0.01%';
  return (Math.round(pct * 100) / 100).toFixed(2) + '%';
}

/**
 * コスト表記つきの消費率表示。
 * "$1.22" → "0.61%"。表記が上限値（"<$0.01"）なら率も上限値として "<0.07%" を返す。
 */
function formatRateText(costText, cost, limit) {
  const base = formatPercent(computeRate(cost, limit));
  if (typeof costText === 'string' && /^\s*</.test(costText) && base !== '—' && base.charAt(0) !== '<') {
    return '<' + base;
  }
  return base;
}

if (typeof globalThis !== 'undefined') {
  globalThis.OCR = Object.assign(globalThis.OCR || {}, {
    parseCost: parseCost,
    computeRate: computeRate,
    formatPercent: formatPercent,
    formatRateText: formatRateText
  });
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    parseCost: parseCost,
    computeRate: computeRate,
    formatPercent: formatPercent,
    formatRateText: formatRateText
  };
}

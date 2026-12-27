'use strict';

/**
 * 月間上限（USD）。
 * 出典: https://opencode.ai/ja/console/go 「利用できるモデル」表（2026-12-27 時点）
 * キーは normalizeModel() 後の文字列。値は { go, goPlus }。
 */
const LIMITS = {
  'kimi k3': { go: 15, goPlus: 60 },
  'glm 5.3 fast': { go: 20, goPlus: 80 },
  'kimi k3.1 pro fast': { go: 20, goPlus: 80 },
  'gemini 4 argon': { go: 15, goPlus: 60 },
  'qwen3.8 max': { go: 15, goPlus: 60 },
  'grok 4.7': { go: 15, goPlus: 60 },
  'glm 5.4': { go: 15, goPlus: 60 },
  'step 5': { go: 15, goPlus: 60 },
  'qwen4 max': { go: 15, goPlus: 60 },
  'kimi k3.1 pro': { go: 60, goPlus: 120 },
  'minimax m4': { go: 15, goPlus: 60 },
  'deepseek v4 pro': { go: 15, goPlus: 60 },
  'gpt 5.6 luna': { go: 15, goPlus: 60 },
  'glm 5.3': { go: 200, goPlus: 400 },
  'kimi k3.2 flash': { go: 15, goPlus: 60 },
  'hy4': { go: 60, goPlus: 240 },
  'minimax m3': { go: 60, goPlus: 180 },
  'mimo v2.6 pro': { go: 15, goPlus: 60 },
  'claude haiku 5.5': { go: 15, goPlus: 60 },
  'minimax m3.1 flash': { go: 20, goPlus: 80 },
  'gpt 6 luna': { go: 15, goPlus: 60 },
  'deepseek v4.1 flash 1214 fast': { go: 20, goPlus: 80 },
  'qwen3.7 plus': { go: 60, goPlus: 180 },
  'qwen3.8 flash': { go: 30, goPlus: 90 },
  'glm 5.3 flash': { go: 60, goPlus: 180 },
  'subq savant 1.4': { go: 30, goPlus: 120 },
  'subq savant 1.5': { go: 30, goPlus: 120 },
  'longcat 2.5': { go: 60, goPlus: 240 },
  'mimo v2.6 flash': { go: 60, goPlus: 120 },
  'muse ember 1.1': { go: 60, goPlus: 240 },
  'deepseek v4.1 flash 1214': { go: 100, goPlus: 200 },
  'hy4.1 flash': { go: 100, goPlus: 200 },
  'beam contributor': { go: Infinity, goPlus: Infinity },
  'iceman contributor free': { go: Infinity, goPlus: Infinity }
};

/** 使用量ページに出る別名 → LIMITS のキー（normalizeModel 後の文字列で書く） */
const ALIASES = {
  // 使用量ページの表示名は 'deepseek-v4.1-flash'（2026-12-27 の実画面で確認）。
  // 公開表の 'DeepSeek V4.1 Flash 1214'（Go $100）に寄せる。確認根拠: 実画面 $4.32 → 4.32%、
  // 8 モデルの合計 ≈8.85% ≒ 公式の月間バー 8%（Fast 版 $20 なら 21.60%・合計 ≈26% で合わない）。
  'deepseek v4.1 flash': 'deepseek v4.1 flash 1214'
};

const ANNOTATIONS_RE = /新着|一部リージョンのみ|期間限定/g;

/** 表示名 → LIMITS のキー形式。小文字化・注記除去・ハイフン→空白・プロバイダ接頭辞除去 */
function normalizeModel(name) {
  if (typeof name !== 'string') return '';
  return name
    .replace(ANNOTATIONS_RE, ' ')
    .replace(/[\u00a0\u3000]/g, ' ')
    .replace(/[-_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
    .split('/')
    .pop()
    .trim();
}

/** 月間上限（USD）。未知なら null、上限なしなら Infinity */
function limitFor(modelName, plan) {
  const raw = normalizeModel(modelName);
  const key = Object.prototype.hasOwnProperty.call(ALIASES, raw) ? ALIASES[raw] : raw;
  if (!Object.prototype.hasOwnProperty.call(LIMITS, key)) return null;
  const entry = LIMITS[key];
  return plan === 'goPlus' ? entry.goPlus : entry.go;
}

/**
 * "$15" → 15。"∞" → Infinity。数値が無ければ null。
 * storage は JSON 化するので Infinity が消える → 生テキストを保存し都度パースする。
 */
function parseLimitValue(text) {
  if (typeof text !== 'string') return null;
  const t = text.replace(/\u00a0/g, ' ').trim();
  if (t === '∞') return Infinity;
  const m = t.match(/-?\d[\d,]*(?:\.\d+)?/);
  if (!m) return null;
  const n = Number(m[0].replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
}

/** [{name, go, goPlus}]（生テキスト）→ { [normalizeModel(name)]: { go, goPlus } } */
function parseLimitRows(rows) {
  const out = {};
  if (!Array.isArray(rows)) return out;
  rows.forEach(function (r) {
    if (!r || typeof r.name !== 'string') return;
    const key = normalizeModel(r.name);
    if (!key) return;
    const go = parseLimitValue(r.go);
    const goPlus = parseLimitValue(r.goPlus);
    if (go === null && goPlus === null) return;
    out[key] = { go: go === null ? goPlus : go, goPlus: goPlus === null ? go : goPlus };
  });
  return out;
}

/** 月間上限の解決: ALIASES → harvested → 静的 LIMITS → null（曖昧な自動 prefix マッチはしない） */
function resolveLimit(modelName, plan, harvested) {
  const raw = normalizeModel(modelName);
  if (!raw) return null;
  const key = Object.prototype.hasOwnProperty.call(ALIASES, raw) ? ALIASES[raw] : raw;
  const h = harvested || {};
  let entry = null;
  if (Object.prototype.hasOwnProperty.call(h, key)) entry = h[key];
  else if (Object.prototype.hasOwnProperty.call(LIMITS, key)) entry = LIMITS[key];
  if (!entry) return null;
  return plan === 'goPlus' ? entry.goPlus : entry.go;
}

if (typeof globalThis !== 'undefined') {
  globalThis.OCR = Object.assign(globalThis.OCR || {}, {
    LIMITS: LIMITS,
    normalizeModel: normalizeModel,
    limitFor: limitFor,
    parseLimitValue: parseLimitValue,
    parseLimitRows: parseLimitRows,
    resolveLimit: resolveLimit
  });
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    LIMITS: LIMITS,
    normalizeModel: normalizeModel,
    limitFor: limitFor,
    parseLimitValue: parseLimitValue,
    parseLimitRows: parseLimitRows,
    resolveLimit: resolveLimit
  };
}

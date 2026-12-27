(function () {
  'use strict';

  const OCR = globalThis.OCR;
  if (!OCR) return;

  const ATTR = 'data-ocr';
  const MODEL_HEADER_RE = /model|モデル/i;
  const COST_HEADER_RE = /cost|コスト|料金|費用|使用額|spend/i;

  /** chrome.i18n のメッセージ取得。無い環境では英語フォールバック */
  function t(key, fallback, subs) {
    try {
      if (typeof chrome !== 'undefined' && chrome.i18n && chrome.i18n.getMessage) {
        const s = chrome.i18n.getMessage(key, subs || []);
        if (s) return s;
      }
    } catch (e) { /* ignore */ }
    return fallback;
  }

  const HEADER_TEXT = t('columnHeader', 'Monthly rate');

  let plan = 'go';
  let timer = null;
  let harvested = null;
  let harvestedAt = 0;
  const STALE_MS = 60 * 24 * 60 * 60 * 1000;
  const GO_PATH_RE = /\/console\/(?:[^/]+\/)?go\/?$/;

  function textOf(el) {
    return el ? (el.textContent || '').trim() : '';
  }

  function cellList(el) {
    return Array.prototype.filter.call(el.children, function (c) {
      return c.tagName === 'TD' || c.tagName === 'TH';
    });
  }

  function isDebug() {
    if (new URLSearchParams(location.search).has('ocr-debug')) return true;
    try {
      return localStorage.getItem('ocr-debug') === '1';
    } catch (e) {
      return false;
    }
  }

  /**
   * 使用量テーブルを探して共通の記述子を返す。
   * { headerCells: Element[], dataRows: Element[][], modelIndex: number, costIndex: number }
   */
  function findTableDescriptor() {
    const tables = document.querySelectorAll('table');
    for (let i = 0; i < tables.length; i++) {
      const rows = Array.prototype.slice.call(tables[i].querySelectorAll('tr'));
      for (let j = 0; j < rows.length; j++) {
        const headerCells = cellList(rows[j]);
        if (headerCells.length < 2) continue;
        const texts = headerCells.map(textOf);
        const modelIndex = texts.findIndex(function (t) { return MODEL_HEADER_RE.test(t); });
        const costIndex = texts.findIndex(function (t) { return COST_HEADER_RE.test(t); });
        if (modelIndex < 0 || costIndex < 0) continue;
        const minCols = Math.max(modelIndex, costIndex) + 1;
        const dataRows = rows
          .slice(j + 1)
          .map(cellList)
          .filter(function (cs) { return cs.length >= minCols; });
        return { headerCells: headerCells, dataRows: dataRows, modelIndex: modelIndex, costIndex: costIndex };
      }
    }
    return null;
  }

  function clearInjected() {
    Array.prototype.forEach.call(document.querySelectorAll('[' + ATTR + ']'), function (el) {
      el.remove();
    });
  }

  // ---- Go 購読ページ（/console/<org>/go）からの上限取得 ----
  // 行には plan-value が 2 組ある（推定リクエスト数 / 月間上限）。金額か ∞ で始まる最後の値を採る。
  function pickPlanValue(tr, tier) {
    const els = tr.querySelectorAll('[data-slot="plan-value"][data-tier="' + tier + '"]');
    for (let i = els.length - 1; i >= 0; i--) {
      const t = (els[i].textContent || '').trim();
      if (/^[$∞]/.test(t)) return t;
    }
    return null;
  }

  function collectLimitRows(doc) {
    const rows = [];
    Array.prototype.forEach.call(doc.querySelectorAll('tr'), function (tr) {
      const nameEl = tr.querySelector('th[scope="row"] span[translate="no"]');
      if (!nameEl) return;
      const go = pickPlanValue(tr, 'go');
      const goPlus = pickPlanValue(tr, 'go-plus');
      if (!go || !goPlus) return;
      rows.push({
        name: (nameEl.textContent || '').trim(),
        go: go,
        goPlus: goPlus
      });
    });
    return rows;
  }

  function acceptHarvest(d) {
    if (d && d.version === 1 && Array.isArray(d.rows) &&
        typeof d.fetchedAt === 'number' && Date.now() - d.fetchedAt < STALE_MS) {
      harvested = OCR.parseLimitRows(d.rows);
      harvestedAt = d.fetchedAt;
    } else {
      harvested = null;
      harvestedAt = 0;
    }
  }

  let lastHarvestJson = '';
  function tryHarvest() {
    if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) return;
    if (!GO_PATH_RE.test(location.pathname)) return;
    const rows = collectLimitRows(document);
    if (rows.length < 20) return;            // 折りたたみ・読込中の半端な表は保存しない
    const json = JSON.stringify(rows);
    if (json === lastHarvestJson) return;    // 同一内容の書き直しを防ぐ
    lastHarvestJson = json;
    chrome.storage.local.set(
      { ocrLimits: { version: 1, fetchedAt: Date.now(), source: 'console-go', rows: rows } },
      function () {
        if (isDebug()) console.log('[OCR] harvested ' + rows.length + ' models from Go page → storage.local');
      }
    );
  }

  function inject() {
    const d = findTableDescriptor();
    if (!d) return;

    if (!d.headerCells.some(function (c) { return c.hasAttribute(ATTR); })) {
      const costHeader = d.headerCells[d.costIndex];
      const th = costHeader.cloneNode(true);
      th.textContent = HEADER_TEXT;
      th.setAttribute(ATTR, 'header');
      th.removeAttribute('data-col');
      costHeader.after(th);
    }

    const debugRows = [];
    d.dataRows.forEach(function (cells) {
      if (cells.some(function (c) { return c.hasAttribute(ATTR); })) return;
      const costCell = cells[d.costIndex];
      if (!costCell) return;
      const model = textOf(cells[d.modelIndex]);
      const costText = textOf(costCell);
      const cost = OCR.parseCost(costText);
      const limit = OCR.resolveLimit(model, plan, harvested);
      const rate = OCR.computeRate(cost, limit);
      const rateText = OCR.formatRateText(costText, cost, limit);

      const td = costCell.cloneNode(true);
      td.textContent = rateText;
      td.removeAttribute('data-col');
      td.setAttribute(ATTR, 'rate');
      if (limit === null) {
        td.title = t('tooltipUnknown', 'Unknown monthly limit');
      } else if (limit === Infinity) {
        td.title = t('tooltipUnlimited', 'No limit (∞)');
      } else if (harvestedAt) {
        td.title = t('tooltipLimitFetched', 'Monthly limit $' + limit + ' (auto-fetched)',
          [String(limit), new Date(harvestedAt).toLocaleDateString()]);
      } else {
        td.title = t('tooltipLimitBundled', 'Monthly limit $' + limit + ' (bundled)', [String(limit)]);
      }
      costCell.after(td);

      debugRows.push({
        model: model,
        costText: costText,
        cost: cost,
        limit: limit,
        rate: rateText
      });
    });

    if (isDebug()) {
      console.log('[OCR] plan=' + plan + ' harvested=' + (harvested ? Object.keys(harvested).length : 0) + ' injected=' + debugRows.length);
      console.table(debugRows);
    }
  }

  function schedule() {
    if (timer) return;
    timer = setTimeout(function () {
      timer = null;
      inject();
      tryHarvest();
    }, 300);
  }

  function start() {
    inject();
    tryHarvest();
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  }

  let bootCount = 0;
  function boot() {
    bootCount += 1;
    if (bootCount < 2) return;   // plan と ocrLimits の両方を読み終えてから start()
    start();
  }

  if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.sync) {
    chrome.storage.sync.get({ plan: 'go' }, function (got) {
      plan = got.plan === 'goPlus' ? 'goPlus' : 'go';
      boot();
    });
    if (chrome.storage.local) {
      chrome.storage.local.get({ ocrLimits: null }, function (got) {
        acceptHarvest(got && got.ocrLimits);
        boot();
      });
    } else {
      bootCount += 1; // local が無い環境では sync のみで起動
      boot();
    }
    chrome.storage.onChanged.addListener(function (changes, area) {
      if (area === 'sync' && changes.plan) {
        plan = changes.plan.newValue === 'goPlus' ? 'goPlus' : 'go';
        clearInjected();
        inject();
      } else if (area === 'local' && changes.ocrLimits) {
        acceptHarvest(changes.ocrLimits.newValue);
        clearInjected();
        inject();
      }
    });
  } else {
    start();
  }
})();

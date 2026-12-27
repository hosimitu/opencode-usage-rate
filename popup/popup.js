const radios = document.querySelectorAll('input[name="plan"]');

chrome.storage.sync.get({ plan: 'go' }, function (got) {
  radios.forEach(function (r) {
    r.checked = r.value === got.plan;
  });
});

radios.forEach(function (r) {
  r.addEventListener('change', function () {
    if (r.checked) chrome.storage.sync.set({ plan: r.value });
  });
});

function t(key, fallback, subs) {
  try {
    const s = chrome.i18n.getMessage(key, subs || []);
    if (s) return s;
  } catch (e) { /* ignore */ }
  return fallback;
}

chrome.storage.local.get({ ocrLimits: null }, function (got) {
  const el = document.getElementById('limit-status');
  const d = got && got.ocrLimits;
  const day = 24 * 60 * 60 * 1000;
  if (d && d.fetchedAt && Date.now() - d.fetchedAt < 60 * day) {
    el.textContent = t('statusFresh', 'Limits: auto-fetched', [new Date(d.fetchedAt).toLocaleDateString()]);
  } else if (d && d.fetchedAt) {
    el.textContent = t('statusStale', 'Limits are stale. Open the Go subscription page to refresh.');
  } else {
    el.textContent = t('statusBundled', 'Limits: bundled. Open the Go subscription page to fetch automatically.');
  }
});

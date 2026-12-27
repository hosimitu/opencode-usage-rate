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

chrome.storage.local.get({ ocrLimits: null }, function (got) {
  const el = document.getElementById('limit-status');
  const d = got && got.ocrLimits;
  const day = 24 * 60 * 60 * 1000;
  if (d && d.fetchedAt && Date.now() - d.fetchedAt < 60 * day) {
    el.textContent = '上限データ: ' + new Date(d.fetchedAt).toLocaleDateString('ja-JP') + ' に自動取得（Go ページを開くと更新）';
  } else if (d && d.fetchedAt) {
    el.textContent = '上限データが古いです。Go 購読ページを開いて更新してください';
  } else {
    el.textContent = '上限データ: 内蔵。Go 購読ページを開くと自動取得します';
  }
});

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

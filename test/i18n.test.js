'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const en = read('_locales/en/messages.json');
const ja = read('_locales/ja/messages.json');
const manifest = read('manifest.json');

const REQUIRED = [
  'extensionDescription', 'columnHeader', 'tooltipUnknown', 'tooltipUnlimited',
  'tooltipLimitFetched', 'tooltipLimitBundled', 'popupTitle', 'planGo', 'planGoPlus',
  'statusFresh', 'statusStale', 'statusBundled'
];

test('_locales: en と ja のキー集合が一致する', () =>
  assert.deepEqual(Object.keys(en).sort(), Object.keys(ja).sort()));

test('_locales: 必須キーが両言語とも message を持つ', () => {
  REQUIRED.forEach((k) => {
    assert.ok(en[k] && en[k].message, 'en missing: ' + k);
    assert.ok(ja[k] && ja[k].message, 'ja missing: ' + k);
  });
});

test('manifest: default_locale=en で _locales が両方ある', () => {
  assert.equal(manifest.default_locale, 'en');
  assert.ok(fs.existsSync(path.join(root, '_locales/en/messages.json')));
  assert.ok(fs.existsSync(path.join(root, '_locales/ja/messages.json')));
});

test('manifest: __MSG_xxx__ の参照先が両ロケールに存在する', () => {
  const refs = JSON.stringify(manifest).match(/__MSG_[A-Za-z0-9_]+__/g) || [];
  assert.ok(refs.length > 0);
  refs.forEach((r) => {
    const k = r.slice(6, -2);
    assert.ok(en[k] && en[k].message, 'en missing ' + k);
    assert.ok(ja[k] && ja[k].message, 'ja missing ' + k);
  });
});

test('popup.html: __MSG_xxx__ の参照先が両ロケールに存在する', () => {
  const html = fs.readFileSync(path.join(root, 'popup/popup.html'), 'utf8');
  const refs = html.match(/__MSG_[A-Za-z0-9_]+__/g) || [];
  assert.ok(refs.length > 0);
  refs.forEach((r) => {
    const k = r.slice(6, -2);
    assert.ok(en[k] && en[k].message, 'en missing ' + k);
    assert.ok(ja[k] && ja[k].message, 'ja missing ' + k);
  });
});

test('placeholders: メッセージ中の $NAME$ に定義がある（両言語）', () => {
  [en, ja].forEach((loc) => {
    Object.keys(loc).forEach((k) => {
      const m = loc[k];
      const tokens = (m.message.match(/\$[A-Za-z0-9_]+\$/g) || []).map((s) => s.slice(1, -1).toLowerCase());
      tokens.forEach((t) => {
        assert.ok(m.placeholders && m.placeholders[t], k + ' missing placeholder: ' + t);
      });
    });
  });
});

test('placeholders: tooltipLimitFetched は $LIMIT$→$1 / $DATE$→$2', () => {
  [en, ja].forEach((loc) => {
    const m = loc.tooltipLimitFetched;
    assert.equal(m.placeholders.limit.content, '$1');
    assert.equal(m.placeholders.date.content, '$2');
    assert.ok(m.message.includes('$LIMIT$') && m.message.includes('$DATE$'));
  });
});

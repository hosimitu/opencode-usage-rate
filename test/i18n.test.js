'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));

const LOCALES = ['en', 'ja', 'zh_CN'];
const messages = Object.fromEntries(LOCALES.map((l) => [l, read('_locales/' + l + '/messages.json')]));
const manifest = read('manifest.json');
const en = messages.en;

const REQUIRED = [
  'extensionDescription', 'columnHeader', 'tooltipUnknown', 'tooltipUnlimited',
  'tooltipLimitFetched', 'tooltipLimitBundled', 'popupTitle', 'planGo', 'planGoPlus',
  'statusFresh', 'statusStale', 'statusBundled'
];

test('_locales: en / ja / zh_CN がそろっている', () => {
  LOCALES.forEach((l) => {
    assert.ok(fs.existsSync(path.join(root, '_locales', l, 'messages.json')), 'missing locale: ' + l);
  });
});

test('_locales: 全ロケールのキー集合が en と一致する', () => {
  LOCALES.forEach((l) => {
    assert.deepEqual(Object.keys(messages[l]).sort(), Object.keys(en).sort(), 'key mismatch: ' + l);
  });
});

test('_locales: 必須キーが全ロケールで message を持つ', () => {
  LOCALES.forEach((l) => {
    REQUIRED.forEach((k) => {
      assert.ok(messages[l][k] && messages[l][k].message, l + ' missing: ' + k);
    });
  });
});

test('manifest: default_locale=en', () => assert.equal(manifest.default_locale, 'en'));

test('manifest: __MSG_xxx__ の参照先が全ロケールに存在する', () => {
  const refs = JSON.stringify(manifest).match(/__MSG_[A-Za-z0-9_]+__/g) || [];
  assert.ok(refs.length > 0);
  refs.forEach((r) => {
    const k = r.slice(6, -2);
    LOCALES.forEach((l) => assert.ok(messages[l][k] && messages[l][k].message, l + ' missing ' + k));
  });
});

test('popup.html: __MSG_xxx__ の参照先が全ロケールに存在する', () => {
  const html = fs.readFileSync(path.join(root, 'popup/popup.html'), 'utf8');
  const refs = html.match(/__MSG_[A-Za-z0-9_]+__/g) || [];
  assert.ok(refs.length > 0);
  refs.forEach((r) => {
    const k = r.slice(6, -2);
    LOCALES.forEach((l) => assert.ok(messages[l][k] && messages[l][k].message, l + ' missing ' + k));
  });
});

test('placeholders: メッセージ中の $NAME$ に定義がある（全ロケール）', () => {
  LOCALES.forEach((l) => {
    const loc = messages[l];
    Object.keys(loc).forEach((k) => {
      const m = loc[k];
      const tokens = (m.message.match(/\$[A-Za-z0-9_]+\$/g) || []).map((s) => s.slice(1, -1).toLowerCase());
      tokens.forEach((t) => {
        assert.ok(m.placeholders && m.placeholders[t], l + '/' + k + ' missing placeholder: ' + t);
      });
    });
  });
});

test('placeholders: tooltipLimitFetched は $LIMIT$→$1 / $DATE$→$2（全ロケール）', () => {
  LOCALES.forEach((l) => {
    const m = messages[l].tooltipLimitFetched;
    assert.equal(m.placeholders.limit.content, '$1', l);
    assert.equal(m.placeholders.date.content, '$2', l);
    assert.ok(m.message.includes('$LIMIT$') && m.message.includes('$DATE$'), l);
  });
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSkin,
  resolveRemoteSkin,
  resolveSkin,
  SKIN_META,
  SKINS,
} from '../src/config/skin.ts';
import {
  createApplePreset,
  exportAppleLayoutJson,
  moveArrayItem,
  sanitizeAppleLayoutConfig,
} from '../src/config/appleLayoutConfig.ts';

test('resolveSkin respects precedence query > session > localStorage > env > default', () => {
  assert.equal(SKINS.includes('apple'), true);
  assert.equal(SKIN_META.length, SKINS.length);
  assert.equal(isSkin('apple'), true);
  assert.equal(isSkin('invalid-skin'), false);

  assert.equal(
    resolveSkin({
      queryTheme: 'apple',
      sessionTheme: 'light',
      storedTheme: 'gold',
      envTheme: 'aurora',
    }),
    'apple',
  );
  assert.equal(
    resolveSkin({
      queryTheme: 'unknown',
      sessionTheme: 'light',
      storedTheme: 'gold',
      envTheme: 'aurora',
    }),
    'light',
  );
  assert.equal(
    resolveSkin({
      storedTheme: 'apple',
      envTheme: 'default',
    }),
    'apple',
  );
  assert.equal(resolveSkin({ envTheme: 'aurora' }), 'aurora');
  assert.equal(resolveSkin({}), 'default');
});

test('createApplePreset creates distinct editorial, tv-plus, and compact presets', () => {
  const editorial = createApplePreset('editorial');
  const tvPlus = createApplePreset('tv-plus');
  const compact = createApplePreset('compact');

  assert.equal(editorial.navPosition, 'top');
  assert.equal(editorial.heroAlign, 'center');
  assert.equal(tvPlus.navPosition, 'top-left');
  assert.equal(tvPlus.heroAlign, 'left');
  assert.equal(tvPlus.homeSections[1], 'continue');
  assert.equal(compact.navPosition, 'dock');
  assert.equal(compact.buttonShape, 'rounded');
  assert.equal(compact.quickDockPosition, 'floating-bottom');
});

test('moveArrayItem moves elements safely without mutating source array', () => {
  const src = ['a', 'b', 'c'];
  assert.deepEqual(moveArrayItem(src, 0, -1), ['a', 'b', 'c']);
  assert.deepEqual(moveArrayItem(src, 2, 1), ['a', 'b', 'c']);
  assert.deepEqual(moveArrayItem(src, 0, 1), ['b', 'a', 'c']);
  assert.deepEqual(moveArrayItem(src, 2, -1), ['a', 'c', 'b']);
  assert.deepEqual(src, ['a', 'b', 'c']);
});

test('sanitizeAppleLayoutConfig recovers from corrupted/partial payloads and preserves custom order', () => {
  const fallback = sanitizeAppleLayoutConfig(null);
  assert.equal(fallback.preset, 'editorial');
  assert.equal(fallback.navItems.length, 5);

  const sanitized = sanitizeAppleLayoutConfig({
    preset: 'tv-plus',
    navPosition: 'bogus',
    buttonShape: 'rounded',
    navItems: [
      { id: 'feed', label: '短剧', visible: false },
      { id: 'feed', label: '重复项忽略', visible: true },
      { id: 'unknown', label: 'x', visible: true },
    ],
    homeSections: ['hot', 'hero', 'invalid', 'hot'],
  });

  assert.equal(sanitized.preset, 'tv-plus');
  assert.equal(sanitized.navPosition, 'top-left');
  assert.equal(sanitized.buttonShape, 'rounded');
  assert.equal(sanitized.navItems[0].id, 'feed');
  assert.equal(sanitized.navItems[0].label, '短剧');
  assert.equal(sanitized.navItems[0].visible, false);
  assert.equal(sanitized.navItems.length, 5);
  assert.equal(sanitized.homeSections[0], 'hot');
  assert.equal(sanitized.homeSections[1], 'hero');
  assert.equal(sanitized.homeSections.length, 6);

  const exported = exportAppleLayoutJson(sanitized);
  const roundTrip = sanitizeAppleLayoutConfig(JSON.parse(exported));
  assert.deepEqual(roundTrip, sanitized);
});

test('resolveRemoteSkin locks skin when allowUserSkin is false and honors ?theme= preview', () => {
  assert.equal(
    resolveRemoteSkin({
      storedTheme: 'gold',
      remoteDefaultSkin: 'apple',
      allowUserSkin: false,
      envTheme: 'default',
    }),
    'apple',
  );
  assert.equal(
    resolveRemoteSkin({
      storedTheme: 'gold',
      remoteDefaultSkin: 'apple',
      allowUserSkin: true,
      envTheme: 'default',
    }),
    'gold',
  );
  assert.equal(
    resolveRemoteSkin({
      queryTheme: 'light',
      storedTheme: 'gold',
      remoteDefaultSkin: 'apple',
      allowUserSkin: false,
    }),
    'light',
  );
  assert.equal(
    resolveRemoteSkin({
      remoteDefaultSkin: 'apple',
      allowUserSkin: true,
      envTheme: 'default',
    }),
    'apple',
  );
});

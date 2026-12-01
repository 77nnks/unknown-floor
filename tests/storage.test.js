import assert from 'node:assert/strict';
import test from 'node:test';
import { Mode } from '../js/game.js';
import { createProfile } from '../js/storage.js';

test('legacy normal records and discoveries are retained alongside a separate hard record', () => {
  const existing = new Map([['unknown-floor:profile:v1', JSON.stringify({
    bestSeconds: 42, clears: 2, discoveries: ['a01', 'a07'], volume: 0.31, muted: true,
  })]]);
  globalThis.window = {
    localStorage: {
      getItem: key => existing.get(key),
      setItem: (key, value) => existing.set(key, value),
    },
  };

  try {
    const profile = createProfile();
    assert.equal(profile.record(Mode.NORMAL).bestSeconds, 42);
    assert.equal(profile.record(Mode.HARD).bestSeconds, null);
    assert.equal(profile.data.lookSensitivity, 1);
    assert.equal(profile.clear(Mode.HARD, 61), true);
    assert.equal(profile.clear(Mode.HARD, 68), false);
    assert.equal(profile.discover('a17'), true);
    assert.equal(profile.discover('a17'), false);
    assert.equal(profile.discover('a01'), false);
    profile.settings({ lookSensitivity: 1.45 });

    const reloaded = createProfile();
    assert.equal(reloaded.record(Mode.NORMAL).bestSeconds, 42);
    assert.equal(reloaded.record(Mode.NORMAL).clears, 2);
    assert.deepEqual(reloaded.record(Mode.HARD), { bestSeconds: 61, clears: 2 });
    assert.deepEqual(reloaded.data.discoveries, ['a01', 'a07', 'a17']);
    assert.equal(reloaded.data.volume, 0.31);
    assert.equal(reloaded.data.lookSensitivity, 1.45);
    assert.equal(reloaded.data.muted, true);
  } finally {
    delete globalThis.window;
  }
});

test('the catalog and both mode records work in memory when browser storage is blocked', () => {
  globalThis.window = {
    get localStorage() { throw new Error('Storage blocked'); },
  };
  try {
    const profile = createProfile();
    profile.discover('a10');
    profile.clear(Mode.NORMAL, 31);
    profile.clear(Mode.HARD, 58);
    profile.settings({ lookSensitivity: 2.6 });
    assert.deepEqual(profile.data.discoveries, ['a10']);
    assert.equal(profile.record(Mode.NORMAL).bestSeconds, 31);
    assert.equal(profile.record(Mode.HARD).bestSeconds, 58);
    assert.equal(profile.data.lookSensitivity, 1.8);
  } finally {
    delete globalThis.window;
  }
});

import { Mode } from './game.js';

const KEY = 'unknown-floor:profile:v1';
const HARD_RECORD_KEY = 'unknown-floor:hard-record:v1';

function readSaved(storage, key) {
  try {
    return JSON.parse(storage?.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

function normalizeRecord(data) {
  return {
    bestSeconds: Number.isFinite(data?.bestSeconds) && data.bestSeconds > 0 ? data.bestSeconds : null,
    clears: Number.isSafeInteger(data?.clears) && data.clears >= 0 ? data.clears : 0,
  };
}

function normalizeProfile(data) {
  return {
    ...normalizeRecord(data),
    discoveries: [...new Set(Array.isArray(data?.discoveries)
      ? data.discoveries.filter(id => typeof id === 'string')
      : [])],
    volume: Number.isFinite(data?.volume) ? Math.max(0, Math.min(1, data.volume)) : 0.45,
    lookSensitivity: Number.isFinite(data?.lookSensitivity) ? Math.max(0.45, Math.min(1.8, data.lookSensitivity)) : 1,
    muted: data?.muted === true,
  };
}

function openSave(storage, key, normalize) {
  let current = normalize(readSaved(storage, key));

  function read() {
    const latest = readSaved(storage, key);
    if (latest) current = normalize(latest);
    return current;
  }

  return {
    read,
    modify(change) {
      const result = change(read());
      try {
        storage?.setItem(key, JSON.stringify(current));
      } catch {
        storage = null;
      }
      return result;
    },
  };
}

export function createProfile() {
  let storage;
  try {
    storage = window.localStorage;
  } catch {
    // The current tab can still track a run when storage is blocked.
  }
  const normal = openSave(storage, KEY, normalizeProfile);
  const hard = openSave(storage, HARD_RECORD_KEY, normalizeRecord);
  const saveFor = mode => mode === Mode.HARD ? hard : normal;

  return {
    get data() {
      return normal.read();
    },
    settings(settings) {
      normal.modify(profile => {
        Object.assign(profile, normalizeProfile({ ...profile, ...settings }));
      });
    },
    discover(id) {
      if (normal.read().discoveries.includes(id)) return false;
      return normal.modify(profile => {
        if (profile.discoveries.includes(id)) return false;
        profile.discoveries.push(id);
        return true;
      });
    },
    record(mode) {
      return saveFor(mode).read();
    },
    clear(mode, seconds) {
      return saveFor(mode).modify(profile => {
        const isBest = profile.bestSeconds === null || seconds < profile.bestSeconds;
        if (isBest) profile.bestSeconds = seconds;
        profile.clears += 1;
        return isBest;
      });
    },
  };
}

export function formatTime(seconds) {
  if (seconds === null) return '––:––.–';
  const tenths = Math.floor(seconds * 10);
  const minutes = Math.floor(tenths / 600);
  const rest = Math.floor(tenths / 10) % 60;
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}.${tenths % 10}`;
}

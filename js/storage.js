const KEY = 'unknown-floor:profile:v1';

function readProfile(storage) {
  try {
    return JSON.parse(storage?.getItem(KEY) ?? 'null');
  } catch {
    return null;
  }
}

function normalize(data) {
  return {
    bestSeconds: Number.isFinite(data?.bestSeconds) && data.bestSeconds > 0 ? data.bestSeconds : null,
    clears: Number.isSafeInteger(data?.clears) && data.clears >= 0 ? data.clears : 0,
    discoveries: [...new Set(Array.isArray(data?.discoveries)
      ? data.discoveries.filter(id => typeof id === 'string')
      : [])],
    volume: Number.isFinite(data?.volume) ? Math.max(0, Math.min(1, data.volume)) : 0.45,
    muted: data?.muted === true,
  };
}

export function createProfile() {
  let storage;
  try {
    storage = window.localStorage;
  } catch {
    // The current tab can still track a run when storage is blocked.
  }
  let current = normalize(readProfile(storage));

  function modify(change) {
    const latest = readProfile(storage);
    if (latest) current = normalize(latest);
    const result = change(current);
    try {
      storage?.setItem(KEY, JSON.stringify(current));
    } catch {
      storage = null;
    }
    return result;
  }

  return {
    get data() {
      return current;
    },
    settings(settings) {
      modify(profile => {
        Object.assign(profile, normalize({ ...profile, ...settings }));
      });
    },
    discover(id) {
      if (current.discoveries.includes(id)) return;
      modify(profile => {
        if (!profile.discoveries.includes(id)) profile.discoveries.push(id);
      });
    },
    clear(seconds) {
      return modify(profile => {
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

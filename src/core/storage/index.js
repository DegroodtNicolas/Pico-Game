// Tiny safe wrapper around localStorage (falls back to memory when unavailable).
const PREFIX = 'pgo:';
const memory = new Map();

function backend() {
  try {
    const ls = globalThis.localStorage;
    if (ls) return ls;
  } catch {
    /* blocked */
  }
  return null;
}

export const storage = {
  get(key, fallback = null) {
    let raw = null;
    try {
      const ls = backend();
      raw = ls ? ls.getItem(PREFIX + key) : memory.get(PREFIX + key) ?? null;
    } catch {
      raw = memory.get(PREFIX + key) ?? null;
    }
    if (raw === null) return fallback;
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    const raw = JSON.stringify(value);
    memory.set(PREFIX + key, raw);
    try {
      backend()?.setItem(PREFIX + key, raw);
    } catch {
      /* quota / private mode: memory copy is enough for this session */
    }
  },
  remove(key) {
    memory.delete(PREFIX + key);
    try {
      backend()?.removeItem(PREFIX + key);
    } catch {
      /* ignore */
    }
  },
};

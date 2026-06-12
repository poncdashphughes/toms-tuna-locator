// In-memory + localStorage cache with TTL

class DataCache {
  constructor() {
    this.store = new Map();
  }

  get(key) {
    // Check memory first
    const entry = this.store.get(key);
    if (entry) {
      if (Date.now() <= entry.expiry) return entry.data;
      this.store.delete(key);
    }
    // Fall back to localStorage
    return this._fromLocalStorage(key);
  }

  set(key, data, ttlMinutes) {
    const expiry = Date.now() + ttlMinutes * 60000;
    this.store.set(key, { data, expiry });
    try {
      localStorage.setItem(`ttl_${key}`, JSON.stringify({ data, expiry }));
    } catch {
      // localStorage full or unavailable — that's fine, memory cache still works
    }
  }

  has(key) {
    return this.get(key) !== null;
  }

  _fromLocalStorage(key) {
    try {
      const raw = localStorage.getItem(`ttl_${key}`);
      if (!raw) return null;
      const { data, expiry } = JSON.parse(raw);
      if (Date.now() > expiry) {
        localStorage.removeItem(`ttl_${key}`);
        return null;
      }
      // Promote back to memory
      this.store.set(key, { data, expiry });
      return data;
    } catch {
      return null;
    }
  }

  clear() {
    this.store.clear();
    // Clear ttl_ prefixed items from localStorage
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('ttl_')) keysToRemove.push(key);
    }
    keysToRemove.forEach(k => localStorage.removeItem(k));
  }
}

export const cache = new DataCache();

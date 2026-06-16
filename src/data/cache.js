// In-memory + localStorage cache with TTL.
//
// Expired entries are kept (not deleted) so getStale() can serve the last
// known value when an upstream feed is failing — better stale data, clearly
// marked, than a red X.

class DataCache {
  constructor() {
    this.store = new Map();
  }

  get(key) {
    const entry = this._entry(key);
    if (entry && Date.now() <= entry.expiry) return entry.data;
    return null;
  }

  // Last known value regardless of TTL: { data, storedAt } or null
  getStale(key) {
    const entry = this._entry(key);
    if (!entry) return null;
    return { data: entry.data, storedAt: entry.storedAt ?? null };
  }

  set(key, data, ttlMinutes) {
    const storedAt = Date.now();
    const expiry = storedAt + ttlMinutes * 60000;
    this.store.set(key, { data, expiry, storedAt });
    try {
      localStorage.setItem(`ttl_${key}`, JSON.stringify({ data, expiry, storedAt }));
    } catch {
      // localStorage full or unavailable — memory cache still works
    }
  }

  has(key) {
    return this.get(key) !== null;
  }

  // Resolve an entry from memory, falling back to localStorage (promoting it
  // back into memory). Does NOT delete on expiry.
  _entry(key) {
    const mem = this.store.get(key);
    if (mem) return mem;
    try {
      const raw = localStorage.getItem(`ttl_${key}`);
      if (!raw) return null;
      const entry = JSON.parse(raw);
      this.store.set(key, entry);
      return entry;
    } catch {
      return null;
    }
  }

  clear() {
    this.store.clear();
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('ttl_')) keysToRemove.push(key);
    }
    keysToRemove.forEach(k => localStorage.removeItem(k));
  }
}

export const cache = new DataCache();

class Cache {
  constructor({ ttl = 60 } = {}) {
    this.ttl = ttl * 1000;
    this.store = new Map();
  }

  _now() {
    return Date.now();
  }

  get(key) {
    const item = this.store.get(key);
    if (!item) return null;
    if (this._now() > item.expire) {
      this.store.delete(key);
      return null;
    }
    return item.value;
  }

  set(key, value) {
    this.store.set(key, { value, expire: this._now() + this.ttl });
  }

  clear() {
    this.store.clear();
  }
}

module.exports = Cache;

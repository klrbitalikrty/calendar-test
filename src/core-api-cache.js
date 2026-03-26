const Redis = require("ioredis");

class CoreApiCache {
  constructor(redis_url, ttl_seconds) {
    this.redis_url = redis_url;
    this.ttl_seconds = ttl_seconds;
    this._redis = null;
  }

  _prefix = "calendar_prices:core_search:";

  connect() {
    if (!this.redis_url) {
      return;
    }
    if (this._redis) {
      return;
    }
    this._redis = new Redis(this.redis_url, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
    });
  }

  async init() {
    if (!this.redis_url) {
      return;
    }
    this.connect();
    await this._redis.connect();
  }

  build_key(dto) {
    const from_city_id = dto?.origin_city_id ?? "";
    const to_city_id = dto?.destination_city_id ?? "";
    const date = dto?.date ?? "";
    return `${this._prefix}${from_city_id}:${to_city_id}:${date}`;
  }

  async get_json(key) {
    if (!this._redis) {
      return null;
    }
    const value = await this._redis.get(key);
    if (!value) {
      return null;
    }
    try {
      return JSON.parse(value);
    } catch (err) {
      return null;
    }
  }

  async set_json(key, value) {
    if (!this._redis) {
      return;
    }
    const ttl = Number(this.ttl_seconds);
    const safe_ttl = Number.isFinite(ttl) && ttl > 0 ? Math.floor(ttl) : 60;
    await this._redis.set(key, JSON.stringify(value), "EX", safe_ttl);
  }

  async clear_all() {
    if (!this._redis) {
      return 0;
    }
    const pattern = `${this._prefix}*`;
    const deleted = await this._scan_delete(pattern);
    return deleted;
  }

  async _scan_delete(pattern) {
    let cursor = "0";
    let deleted_total = 0;
    do {
      const result = await this._redis.scan(cursor, "MATCH", pattern, "COUNT", 500);
      cursor = result[0];
      const keys = result[1] || [];
      if (keys.length > 0) {
        const deleted = await this._redis.del(keys);
        deleted_total += Number(deleted) || 0;
      }
    } while (cursor !== "0");
    return deleted_total;
  }

  async close() {
    if (!this._redis) {
      return;
    }
    const redis = this._redis;
    this._redis = null;
    await redis.quit();
  }
}

module.exports = { CoreApiCache };


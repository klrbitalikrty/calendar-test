class Randomizer {
  constructor(seed = Date.now()) {
    this._seed = this._normalize_seed(seed);
    this._state = this._seed;
  }

  _normalize_seed(seed) {
    const n = Number(seed);
    if (!Number.isFinite(n)) return 1;
    return n >>> 0 || 1;
  }

  _next_u32() {
    let t = (this._state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }

  _next() {
    return this._next_u32() / 4294967296;
  }

  random_int(min_inclusive, max_inclusive) {
    const min = Math.ceil(min_inclusive);
    const max = Math.floor(max_inclusive);
    if (max < min) throw new Error("max_inclusive must be >= min_inclusive");
    return Math.floor(this._next() * (max - min + 1)) + min;
  }

  random_float(min_inclusive, max_inclusive) {
    const min = Number(min_inclusive);
    const max = Number(max_inclusive);
    if (!Number.isFinite(min) || !Number.isFinite(max)) {
      throw new Error("min_inclusive and max_inclusive must be numbers");
    }
    if (max < min) throw new Error("max_inclusive must be >= min_inclusive");
    return this._next() * (max - min) + min;
  }

  choice(items) {
    if (!Array.isArray(items) || items.length === 0) {
      throw new Error("items must be a non-empty array");
    }
    const idx = this.random_int(0, items.length - 1);
    return items[idx];
  }

  shuffle(items) {
    if (!Array.isArray(items)) throw new Error("items must be an array");
    const out = items.slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = this.random_int(0, i);
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }
}

module.exports = { Randomizer };

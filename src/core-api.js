const { default: axios } = require("axios");
const { SearchModel } = require("./models/search.model");

class CoreApi {
  constructor(url, cache) {
    this.url = url;
    this.cache = cache;
    this._init_axios();
  }

  _axios = null;

  _init_axios() {
    this._axios = axios.create({
      baseURL: this.url,
      headers: {
        "Content-Type": "application/json",
      },
    });
  }
  async search(dto) {
    const cache_key = this.cache?.build_key ? this.cache.build_key(dto) : null;
    if (cache_key && this.cache?.get_json) {
      const cached = await this.cache.get_json(cache_key);
      if (cached?.items && Array.isArray(cached.items)) {
        return new SearchModel(cached.items);
      }
    }
    const response = await this._axios.get("/api/booking/search", {
      params: {
        from_city_id: dto.origin_city_id,
        to_city_id: dto.destination_city_id,
        passengers: 1,
        departure_date: dto.date,
        currency_id: 1,
      },
    });
    if (cache_key && this.cache?.set_json) {
      await this.cache.set_json(cache_key, { items: response.data.items });
    }
    return new SearchModel(response.data.items);
  }
}

module.exports = { CoreApi };

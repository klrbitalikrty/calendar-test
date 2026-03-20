const axios = require("axios");
const { CalendarModel } = require("./models/calendar.model");

class MsApi {
  constructor(url) {
    this.url = url;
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

  async getPriceCalendar(dto) {
    const response = await this._axios.get("/v1/search/price-calendar", {
      params: {
        origin_city_id: dto.origin_city_id,
        destination_city_id: dto.destination_city_id,
        date_from: dto.date_from,
        date_to: dto.date_to,
        currency: dto.currency,
        source: "trip-index",
      },
    });
    return new CalendarModel(response.data);
  }
}

module.exports = { MsApi };

const { format } = require("date-fns");
const { PriceCompare } = require("./utils/price-compare");
const { CompareResultModel } = require("./models/compare-result.model");
const { ResultsModel } = require("./models/results.model");

class Iterator {
  constructor(config, msApi, coreApi) {
    this.config = config;
    this.msApi = msApi;
    this.coreApi = coreApi;
  }

  async iterateAll() {
    const pairs = this.config.getPairs();
    const results = new ResultsModel();

    await Promise.all(
      pairs.map(async (cityPair) => {
        await this.iterateOne(cityPair, results);
      })
    );
    return results;
  }

  async iterateByKey(key) {
    const pairs = this.config.getPairs();
    const pair = pairs.find((pair) => pair.key === key);
    if (!pair) {
      throw new Error(`Pair with key ${key} not found`);
    }
    const results = new ResultsModel();
    await this.iterateOne(pair, results);
    return results;
  }

  async iterateOne(cityPair, results) {
    const dateFrom = new Date();
    const dateTo = new Date(new Date().getTime() + 1000 * 60 * 60 * 24 * 30);

    const priceCalendar = await this.msApi.getPriceCalendar({
      origin_city_id: cityPair.origin_city_id,
      destination_city_id: cityPair.destination_city_id,
      date_from: dateFrom,
      date_to: dateTo,
      source: "trip-index",
    });
    const days_to_check = 12;
    const step_days = 3;

    const start_day = new Date(dateFrom.getTime());
    start_day.setDate(start_day.getDate() + 1);

    for (let i = 0; i < days_to_check; i++) {
      const day = new Date(start_day.getTime());
      day.setDate(day.getDate() + i * step_days);

      if (day.getTime() > dateTo.getTime()) break;

      const result = await this._checkDate(priceCalendar, day, cityPair);
      results.push(result);
    }
  }

  async _checkDate(priceCalendar, day, cityPair) {
    const dayString = format(day, "yyyy-MM-dd");
    const priceItem = priceCalendar.getForDate(dayString);
    const search = await this.coreApi.search({
      origin_city_id: cityPair.origin_city_id,
      destination_city_id: cityPair.destination_city_id,
      date: dayString,
    });

    const core_prices = search.getPrices();
    const core_has_price = core_prices.some((p) => {
      const price_num = Number(p?.price);
      return Number.isFinite(price_num);
    });

    let lowest_price = null;
    if (core_has_price) {
      const min_price = core_prices.reduce((acc, p) => {
        const price_num = Number(p?.price);
        if (!Number.isFinite(price_num)) return acc;
        return Math.min(acc, price_num);
      }, Infinity);

      lowest_price = Number.isFinite(min_price) ? min_price : null;
    }

    const calendar_price_num = Number(priceItem?.price);
    const calendar_has_price = Number.isFinite(calendar_price_num);

    if (!calendar_has_price && !core_has_price) {
      const result = new CompareResultModel(true, true, dayString);
      result.calendarPrice = null;
      result.lowestPrice = null;
      result.name = cityPair.name ?? null;
      result.corePrices = [];
      return result;
    }

    if (!calendar_has_price || !core_has_price) {
      const result = new CompareResultModel(false, false, dayString);
      result.calendarPrice = calendar_has_price ? priceItem.price : null;
      result.lowestPrice = core_has_price ? lowest_price : null;
      result.name = cityPair.name ?? search.getName();
      result.corePrices = core_prices;
      return result;
    }

    const result = PriceCompare.compare(search, priceItem);
    result.name = cityPair.name ?? result.name;
    return result;
  }
}

module.exports = { Iterator };

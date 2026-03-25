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
    const iterations = this._resolvePositiveInt(
      this.config.getOption("iterations", 12),
      12
    );
    const step_days = this._resolvePositiveInt(
      this.config.getOption("day-step", 3),
      3
    );

    const start_day = new Date(dateFrom.getTime());
    start_day.setDate(start_day.getDate() + 1);

    for (let i = 0; i < iterations; i++) {
      const day = new Date(start_day.getTime());
      day.setDate(day.getDate() + i * step_days);

      if (day.getTime() > dateTo.getTime()) break;

      const result = await this._checkDate(priceCalendar, day, cityPair);
      results.push(result);
    }
  }

  async _checkDate(priceCalendar, day, cityPair) {
    const day_string = format(day, "yyyy-MM-dd");
    const price_item = priceCalendar.getForDate(day_string);
    const search = await this.coreApi.search({
      origin_city_id: cityPair.origin_city_id,
      destination_city_id: cityPair.destination_city_id,
      date: day_string,
    });

    const core_prices = search.getPrices();
    const core_has_price = core_prices.some((item) => {
      const price_num = Number(item?.price);
      return Number.isFinite(price_num);
    });
    const lowest_price = this._resolveLowestPrice(core_prices, core_has_price);
    const calendar_price_num = Number(price_item?.price);
    const calendar_has_price = Number.isFinite(calendar_price_num);
    const result_meta = this._buildResultMeta(
      cityPair,
      price_item,
      priceCalendar,
      core_prices
    );

    if (!calendar_has_price && !core_has_price) {
      const result = new CompareResultModel(true, true, day_string);
      result.calendarPrice = null;
      result.lowestPrice = null;
      result.name = cityPair.name ?? null;
      result.corePrices = [];
      return this._applyResultMeta(result, result_meta);
    }

    if (!calendar_has_price || !core_has_price) {
      const result = new CompareResultModel(false, false, day_string);
      result.calendarPrice = calendar_has_price ? price_item.price : null;
      result.lowestPrice = core_has_price ? lowest_price : null;
      result.name = cityPair.name ?? search.getName();
      result.corePrices = core_prices;
      return this._applyResultMeta(result, result_meta);
    }

    const result = PriceCompare.compare(search, price_item);
    result.name = cityPair.name ?? result.name;
    return this._applyResultMeta(result, result_meta);
  }

  _resolveLowestPrice(core_prices, core_has_price) {
    if (!core_has_price) {
      return null;
    }

    const min_price = core_prices.reduce((acc, item) => {
      const price_num = Number(item?.price);
      if (!Number.isFinite(price_num)) return acc;
      return Math.min(acc, price_num);
    }, Infinity);

    return Number.isFinite(min_price) ? min_price : null;
  }

  _buildResultMeta(cityPair, price_item, price_calendar, core_prices) {
    return {
      routeKey: cityPair?.key ?? null,
      originCityId: cityPair?.origin_city_id ?? null,
      destinationCityId: cityPair?.destination_city_id ?? null,
      calendarCurrency: price_item?.currency ?? price_calendar?.currency ?? null,
      calendarResultId: price_item?.id ?? null,
      coreResultsCount: core_prices.filter((item) => item).length,
    };
  }

  _applyResultMeta(result, result_meta) {
    result.routeKey = result_meta.routeKey;
    result.originCityId = result_meta.originCityId;
    result.destinationCityId = result_meta.destinationCityId;
    result.calendarCurrency = result_meta.calendarCurrency;
    result.calendarResultId = result_meta.calendarResultId;
    result.coreResultsCount = result_meta.coreResultsCount;
    return result;
  }

  _resolvePositiveInt(value, fallback) {
    const num = Number(value);
    if (!Number.isFinite(num)) {
      return fallback;
    }

    const normalized = Math.floor(num);
    if (normalized < 1) {
      return fallback;
    }

    return normalized;
  }
}

module.exports = { Iterator };

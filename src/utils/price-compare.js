const { CompareResultModel } = require("../models/compare-result.model");

const UAH_TOLERANCE = 1;

class PriceCompare {
  static compare(searchModel, priceItem) {
    const lowestPrice = searchModel.getLowestPrice();
    const prices = searchModel.getPrices();
    const result = new CompareResultModel(false, false, priceItem.date);
    const calendar_currency = this._resolve_calendar_currency(
      priceItem,
      prices,
    );

    result.calendarPrice = priceItem.price;
    result.corePrices = prices;
    result.lowestPrice = lowestPrice;
    result.name = searchModel.getName();

    const calendar_price_num = Number(priceItem?.price);
    if (!Number.isFinite(calendar_price_num)) {
      return result;
    }

    if (
      lowestPrice !== null &&
      this._is_price_match(
        calendar_price_num,
        lowestPrice,
        calendar_currency,
      )
    ) {
      result.equalLowestPrice = true;
      result.equalAnyPrice = true;
      result.toleranceMatch =
        calendar_price_num !== lowestPrice &&
        this._is_uah_currency(calendar_currency);
      return result;
    }

    const matched_any_price = prices.find((price) => {
      const price_num = Number(price?.price);
      return Number.isFinite(price_num)
        ? this._is_price_match(
            calendar_price_num,
            price_num,
            calendar_currency,
          )
        : false;
    });
    if (matched_any_price) {
      result.equalAnyPrice = true;
      const matched_price_num = Number(matched_any_price?.price);
      result.toleranceMatch =
        Number.isFinite(matched_price_num) &&
        calendar_price_num !== matched_price_num &&
        this._is_uah_currency(calendar_currency);
      return result;
    }

    return result;
  }

  static _is_price_match(calendar_price, compared_price, calendar_currency) {
    if (calendar_price === compared_price) {
      return true;
    }
    if (!this._is_uah_currency(calendar_currency)) {
      return false;
    }
    return Math.abs(calendar_price - compared_price) <= UAH_TOLERANCE;
  }

  static _is_uah_currency(currency) {
    return String(currency || "").toUpperCase() === "UAH";
  }

  static _resolve_calendar_currency(price_item, prices) {
    const calendar_currency = String(price_item?.currency || "").toUpperCase();
    if (calendar_currency) {
      return calendar_currency;
    }
    const core_currency = prices.find((price) => price?.currency)?.currency;
    return String(core_currency || "").toUpperCase();
  }
}

module.exports = { PriceCompare };

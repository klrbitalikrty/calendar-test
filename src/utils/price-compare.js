const { CompareResultModel } = require("../models/compare-result.model");

class PriceCompare {
  static compare(searchModel, priceItem) {
    const lowestPrice = searchModel.getLowestPrice();
    const prices = searchModel.getPrices();
    const result = new CompareResultModel(false, false, priceItem.date);

    result.calendarPrice = priceItem.price;
    result.corePrices = prices;
    result.lowestPrice = lowestPrice;
    result.name = searchModel.getName();

    const calendar_price_num = Number(priceItem?.price);
    if (!Number.isFinite(calendar_price_num)) {
      return result;
    }

    if (lowestPrice !== null && lowestPrice === calendar_price_num) {
      result.equalLowestPrice = true;
      result.equalAnyPrice = true;
      return result;
    }

    if (
      prices.some((price) => {
        const price_num = Number(price?.price);
        return Number.isFinite(price_num)
          ? price_num === calendar_price_num
          : false;
      })
    ) {
      result.equalAnyPrice = true;
      return result;
    }

    return result;
  }
}

module.exports = { PriceCompare };

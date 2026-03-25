class SearchModel {
  constructor(items) {
    this.items = items;
  }

  getPrices() {
    return this.items
      .filter((item) => item?.price)
      .map((item) => {
        return {
          id: item.id,
          price: item.price.value,
          currency: item.price.currency,
        };
      });
  }

  getLowestPrice() {
    const prices = this.getPrices();
    const valid_prices = prices
      .map((price) => Number(price?.price))
      .filter((price) => Number.isFinite(price));

    if (valid_prices.length === 0) {
      return null;
    }

    return valid_prices.reduce((min, price) => {
      return Math.min(min, price);
    }, Infinity);
  }

  getName() {
    if (this.items.length === 0) {
      return null;
    }
    return this.items[0].route_name;
  }
}

module.exports = { SearchModel };

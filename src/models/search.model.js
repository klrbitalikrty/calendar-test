class SearchModel {
  constructor(items) {
    this.items = items;
  }

  _resolve_uniq_route_id(item) {
    if (item?.uniq_route_id !== undefined && item?.uniq_route_id !== null) {
      return item.uniq_route_id;
    }
    if (item?.route_id !== undefined && item?.route_id !== null) {
      return item.route_id;
    }
    const nested_route_id = item?.routes?.[0]?.route?.id;
    return nested_route_id !== undefined && nested_route_id !== null
      ? nested_route_id
      : null;
  }

  getPrices() {
    return this.items
      .filter((item) => item?.price)
      .map((item) => {
        return {
          id: item.id,
          price: item.price.value,
          currency: item.price.currency,
          uniq_route_id: this._resolve_uniq_route_id(item),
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

const { Randomizer } = require("../utils/randomizer");

class CalendarModel {
  items = [];
  currency = null;
  randomizer = null;

  constructor(data) {
    this.items = data.items;
    this.currency = data.currency;
    this.randomizer = new Randomizer(Date.now());
  }

  getTotalItems() {
    return this.items.length;
  }

  getForDate(date) {
    return this.items.find((item) => item.date === date);
  }
}

module.exports = { CalendarModel };

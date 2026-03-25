class CompareResultModel {
  constructor(equalLowestPrice, equalAnyPrice, day) {
    this.equalLowestPrice = equalLowestPrice;
    this.equalAnyPrice = equalAnyPrice;
    this.toleranceMatch = false;
    this.day = day;
  }
}

module.exports = { CompareResultModel };

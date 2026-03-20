class ResultsModel {
  constructor(results) {
    this.results = results || [];
  }

  push(result) {
    this.results.push(result);
  }

  get_valid_results() {
    return this.results.filter((r) => r && r !== false);
  }

  get_qual_any_stats() {
    const valid_results = this.get_valid_results();
    const total_count = valid_results.length;

    const matched_count = valid_results.reduce((acc, r) => {
      return r?.equalAnyPrice === true ? acc + 1 : acc;
    }, 0);

    const percent =
      total_count === 0 ? 0 : (matched_count / total_count) * 100;

    return { matched_count, total_count, percent };
  }

  get_qual_lowest_stats() {
    const valid_results = this.get_valid_results();
    const total_count = valid_results.length;

    const matched_count = valid_results.reduce((acc, r) => {
      return r?.equalLowestPrice === true ? acc + 1 : acc;
    }, 0);

    const percent =
      total_count === 0 ? 0 : (matched_count / total_count) * 100;

    return { matched_count, total_count, percent };
  }

  get_exact_price_match_stats() {
    return this.get_qual_any_stats();
  }

  get_exact_price_match_percent() {
    return this.get_exact_price_match_stats().percent;
  }
}

module.exports = { ResultsModel };

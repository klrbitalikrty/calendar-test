const { render_route_detail_page } = require("./render-route-detail");

function render_results_to_html(results_model, output_title) {
  const results = Array.isArray(results_model?.results)
    ? results_model.results
    : [];
  const compare_results = results.filter((r) => r && r !== false);

  const qual_any_stats = results_model?.get_qual_any_stats
    ? results_model.get_qual_any_stats()
    : { matched_count: 0, total_count: compare_results.length, percent: 0 };

  const qual_lowest_stats = results_model?.get_qual_lowest_stats
    ? results_model.get_qual_lowest_stats()
    : { matched_count: 0, total_count: compare_results.length, percent: 0 };

  return render_route_detail_page({
    compare_results,
    output_title,
    qual_any_stats,
    qual_lowest_stats,
    back_href: null,
  });
}

module.exports = { render_results_to_html };

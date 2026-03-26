const { ResultsModel } = require("./models/results.model");
const { escape_html } = require("./render-html-shared");
const {
  count_bucket_stats,
  sanitize_route_filename,
} = require("./utils/route-utils");

const INDEX_EXTRA_STYLES = `
    body { font-family: Roboto, -apple-system, BlinkMacSystemFont, Segoe UI, Arial, sans-serif; margin: 24px; font-size: 12px; }
    .table-wrap { overflow-x: auto; width: 100%; }
    table { border-collapse: collapse; width: 100%; min-width: 960px; }
    th, td { border: 1px solid #ddd; padding: 7px; vertical-align: top; font-size: 12px; }
    th { background: #f6f6f6; text-align: left; font-size: 11px; }
    .muted { color: #777; }
    .col-num { text-align: right; white-space: nowrap; }
    .col-link { white-space: nowrap; }
    .col-name { min-width: 180px; }
    .col-uniq-route-ids { min-width: 220px; }
`;

function _sort_route_entries(map) {
  const entries = Array.from(map.entries());
  entries.sort((a, b) => {
    const name_a = a[1][0]?.name || a[0];
    const name_b = b[1][0]?.name || b[0];
    return String(name_a).localeCompare(String(name_b), "uk");
  });
  return entries;
}

function render_index_page(results_model, grouped_by_route) {
  const compare_results = results_model.get_valid_results();
  const output_title = "Calendar prices — маршрути";

  const qual_any_stats = results_model.get_qual_any_stats();
  const qual_lowest_stats = results_model.get_qual_lowest_stats();
  const qual_any_percent_rounded = Number(qual_any_stats.percent.toFixed(2));
  const qual_lowest_percent_rounded = Number(
    qual_lowest_stats.percent.toFixed(2),
  );

  const global_buckets = count_bucket_stats(compare_results);

  const route_rows = [];
  const sorted_entries = _sort_route_entries(grouped_by_route);

  for (const [route_key, route_results] of sorted_entries) {
    const sorted_route = [...route_results].sort((a, b) =>
      String(a?.day ?? "").localeCompare(String(b?.day ?? "")),
    );
    const sub_model = new ResultsModel(sorted_route);
    const route_qual_any = sub_model.get_qual_any_stats();
    const route_qual_lowest = sub_model.get_qual_lowest_stats();
    const route_any_pct = Number(route_qual_any.percent.toFixed(2));
    const route_lowest_pct = Number(route_qual_lowest.percent.toFixed(2));
    const buckets = count_bucket_stats(sorted_route);
    const route_name = sorted_route[0]?.name ?? route_key;
    const file_slug = sanitize_route_filename(route_key);
    const detail_href = `routes/${file_slug}.html`;
    const uniq_route_ids = Array.from(
      new Set(
        sorted_route.flatMap((result) => {
          const core_prices = Array.isArray(result?.corePrices)
            ? result.corePrices
            : [];
          return core_prices
            .map((price) => price?.uniq_route_id ?? null)
            .filter((id) => id !== null);
        }),
      ),
    );
    const uniq_route_ids_text = uniq_route_ids.length
      ? uniq_route_ids.join(", ")
      : "—";

    route_rows.push(`<tr>
<td class="col-name">${escape_html(route_name)}</td>
<td>${escape_html(route_key)}</td>
<td class="col-uniq-route-ids">${escape_html(uniq_route_ids_text)}</td>
<td class="col-num">${escape_html(sorted_route.length)}</td>
<td class="col-num">${escape_html(buckets.normal)}</td>
<td class="col-num">${escape_html(buckets.yellow)}</td>
<td class="col-num">${escape_html(buckets.red)}</td>
<td class="col-num">${escape_html(buckets.tolerance)}</td>
<td class="col-num">${escape_html(route_any_pct)}%</td>
<td class="col-num">${escape_html(route_lowest_pct)}%</td>
<td class="col-link"><a href="${escape_html(detail_href)}">Деталі</a></td>
</tr>`);
  }

  const route_rows_html = route_rows.join("\n");

  return `<!doctype html>
<html lang="uk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape_html(output_title)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500&display=swap" rel="stylesheet">
  <style>
${INDEX_EXTRA_STYLES}
  </style>
</head>
<body>
  <h1>${escape_html(output_title)}</h1>
  <div class="muted">Маршрутів: ${escape_html(sorted_entries.length)}</div>
  <div class="muted">Перевірок (днів): ${escape_html(compare_results.length)}</div>
  <div class="muted">
    Якість (Any): ${escape_html(qual_any_percent_rounded)}%
    (${escape_html(qual_any_stats.matched_count)}/${escape_html(
    qual_any_stats.total_count,
  )})
  </div>
  <div class="muted">
    Якість (Lowest): ${escape_html(qual_lowest_percent_rounded)}%
    (${escape_html(qual_lowest_stats.matched_count)}/${escape_html(
    qual_lowest_stats.total_count,
  )})
  </div>
  <div class="muted">
    Усі дні: норма ${escape_html(global_buckets.normal)} · жовтий
    ${escape_html(global_buckets.yellow)} · червоний
    ${escape_html(global_buckets.red)} · толеранс
    ${escape_html(global_buckets.tolerance)}
  </div>
  <div class="muted">Синій рядок у деталях: допустима різниця ±1 грн</div>
  <div class="table-wrap">
  <table>
    <thead>
      <tr>
        <th class="col-name">Маршрут</th>
        <th>Key</th>
        <th class="col-uniq-route-ids">Core uniq route ids</th>
        <th class="col-num">Днів</th>
        <th class="col-num">Норма</th>
        <th class="col-num">Жовтий</th>
        <th class="col-num">Червоний</th>
        <th class="col-num">Толеранс</th>
        <th class="col-num">Any %</th>
        <th class="col-num">Lowest %</th>
        <th class="col-link">Деталі</th>
      </tr>
    </thead>
    <tbody>
      ${route_rows_html}
    </tbody>
  </table>
  </div>
</body>
</html>`;
}

module.exports = {
  render_index_page,
};

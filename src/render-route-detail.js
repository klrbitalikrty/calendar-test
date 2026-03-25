const { ResultsModel } = require("./models/results.model");
const { escape_html, format_day_uk, DETAIL_PAGE_STYLES } = require("./render-html-shared");
const {
  bucket_to_row_class,
  get_result_row_bucket,
} = require("./utils/route-utils");

function _build_unique_core_prices(core_prices) {
  return core_prices.filter((item, index, array) => {
    const item_id = item?.id ?? "";
    const item_price = item?.price ?? "";
    const item_currency = item?.currency ?? "";
    const item_key = `${item_id}|${item_price}|${item_currency}`;
    return (
      array.findIndex((candidate) => {
        const candidate_id = candidate?.id ?? "";
        const candidate_price = candidate?.price ?? "";
        const candidate_currency = candidate?.currency ?? "";
        const candidate_key =
          `${candidate_id}|${candidate_price}|${candidate_currency}`;
        return candidate_key === item_key;
      }) === index
    );
  });
}

function _build_row_html(r) {
  const core_prices = Array.isArray(r.corePrices) ? r.corePrices : [];
  const unique_core_prices = _build_unique_core_prices(core_prices);
  const core_price_ids = unique_core_prices
    .map((item) => item?.id ?? null)
    .filter((id) => id !== null);
  const core_price_currencies = unique_core_prices
    .map((item) => item?.currency ?? null)
    .filter((currency) => currency !== null);

  const core_prices_items = unique_core_prices.length
    ? unique_core_prices
        .map((p) => {
          const id = p?.id ?? null;
          const price = p?.price ?? null;
          const currency = p?.currency ?? null;
          if (price === null || currency === null) {
            return `<li>${escape_html(id)}: —</li>`;
          }
          return `<li>${escape_html(id)}: ${escape_html(
            `${price} (${currency})`,
          )}</li>`;
        })
        .join("")
    : "<li>—</li>";

  const name = r?.name ?? null;
  const day = r?.day ?? null;
  const day_text = format_day_uk(day);
  const calendar_price = r?.calendarPrice ?? null;
  const lowest_price = r?.lowestPrice ?? null;
  const equal_lowest = (r?.equalLowestPrice ?? false) === true;
  const equal_any = (r?.equalAnyPrice ?? false) === true;
  const route_key = r?.routeKey ?? null;
  const origin_city_id = r?.originCityId ?? null;
  const destination_city_id = r?.destinationCityId ?? null;
  const calendar_currency = r?.calendarCurrency ?? null;
  const calendar_result_id = r?.calendarResultId ?? null;
  const core_results_count =
    r?.coreResultsCount ?? unique_core_prices.length;
  const core_ids_text = core_price_ids.length
    ? core_price_ids.join(", ")
    : "—";
  const core_currencies_text = core_price_currencies.length
    ? core_price_currencies.join(", ")
    : "—";

  const bucket = get_result_row_bucket(r);
  const row_class = bucket_to_row_class(bucket);

  const core_prices_html = `<ul>${core_prices_items}</ul>`;

  const row_html = `<tr class="${row_class}">
<td class="col-date" title="${escape_html(day)}">${escape_html(day_text)}</td>
<td>${escape_html(name)}</td>
<td>${escape_html(calendar_price)}</td>
<td>${escape_html(calendar_currency)}</td>
<td>${escape_html(lowest_price)}</td>
<td>${escape_html(equal_lowest)}</td>
<td>${escape_html(equal_any)}</td>
<td class="col-id">${escape_html(route_key)}</td>
<td class="col-id">${escape_html(origin_city_id)}</td>
<td class="col-id">${escape_html(destination_city_id)}</td>
<td class="col-id">${escape_html(calendar_result_id)}</td>
<td>${escape_html(core_results_count)}</td>
<td class="col-id">${escape_html(core_ids_text)}</td>
<td>${escape_html(core_currencies_text)}</td>
<td class="col-core-prices">${core_prices_html}</td>
</tr>`;

  return row_html;
}

function render_route_detail_page(options) {
  const compare_results = Array.isArray(options.compare_results)
    ? options.compare_results
    : [];
  const output_title = options.output_title ?? "";
  const back_href = options.back_href ?? null;

  const sorted = [...compare_results].sort((a, b) =>
    String(a?.day ?? "").localeCompare(String(b?.day ?? "")),
  );

  let qual_any_stats = options.qual_any_stats;
  let qual_lowest_stats = options.qual_lowest_stats;
  if (!qual_any_stats || !qual_lowest_stats) {
    const sub_model = new ResultsModel(sorted);
    qual_any_stats = qual_any_stats || sub_model.get_qual_any_stats();
    qual_lowest_stats = qual_lowest_stats || sub_model.get_qual_lowest_stats();
  }

  const qual_any_percent_rounded = Number(qual_any_stats.percent.toFixed(2));
  const qual_lowest_percent_rounded = Number(
    qual_lowest_stats.percent.toFixed(2),
  );

  const rows = sorted.map((r) => _build_row_html(r)).join("\n");

  const back_block = back_href
    ? `<p><a class="back" href="${escape_html(back_href)}">← До списку маршрутів</a></p>`
    : "";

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
${DETAIL_PAGE_STYLES}
  </style>
</head>
<body>
  ${back_block}
  <h1>${escape_html(output_title)}</h1>
  <div class="muted">Результатів: ${escape_html(sorted.length)}</div>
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
  <div class="muted">Синій рядок: допустима різниця ±1 грн</div>
  <div class="table-wrap">
  <table>
    <thead>
      <tr>
        <th class="col-date">Дата</th>
        <th>Route name</th>
        <th>Calendar price</th>
        <th>Calendar currency</th>
        <th>Lowest price</th>
        <th>Equal lowest</th>
        <th>Equal any</th>
        <th class="col-id">Route key</th>
        <th class="col-id">Origin city id</th>
        <th class="col-id">Destination city id</th>
        <th class="col-id">Calendar result id</th>
        <th>Core results count</th>
        <th class="col-id">Core result ids</th>
        <th>Core currencies</th>
        <th class="col-core-prices">Core prices</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>
  </div>
</body>
</html>`;
}

module.exports = {
  render_route_detail_page,
};

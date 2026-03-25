const { format, parseISO } = require("date-fns");
const uk_locale = require("date-fns/locale/uk");

function escape_html(text) {
  if (text === null || text === undefined) return "";
  const str = String(text);
  return str.replace(/[&<>"']/g, (char) => {
    if (char === "&") return "&amp;";
    if (char === "<") return "&lt;";
    if (char === ">") return "&gt;";
    if (char === '"') return "&quot;";
    if (char === "'") return "&#39;";
    return char;
  });
}

function format_day_uk(day) {
  if (!day) return "";
  try {
    const parsed = parseISO(day);
    return format(parsed, "d MMMM", { locale: uk_locale });
  } catch (err) {
    return String(day);
  }
}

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

  const qual_any_percent_rounded = Number(qual_any_stats.percent.toFixed(2));
  const qual_lowest_percent_rounded = Number(
    qual_lowest_stats.percent.toFixed(2),
  );

  const red_rows = [];
  const yellow_rows = [];
  const tolerance_rows = [];
  const normal_rows = [];

  compare_results.forEach((r) => {
    const core_prices = Array.isArray(r.corePrices) ? r.corePrices : [];
    const unique_core_prices = core_prices.filter((item, index, array) => {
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
    const tolerance_match = (r?.toleranceMatch ?? false) === true;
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

    let row_class = "";
    if (tolerance_match === true) {
      row_class = "row-warn-tolerance";
    } else if (equal_any === true && equal_lowest === false) {
      row_class = "row-warn-yellow";
    } else if (equal_any === false && equal_lowest === false) {
      row_class = "row-warn-red";
    }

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

    if (row_class === "row-warn-red") {
      red_rows.push(row_html);
    } else if (row_class === "row-warn-yellow") {
      yellow_rows.push(row_html);
    } else if (row_class === "row-warn-tolerance") {
      tolerance_rows.push(row_html);
    } else {
      normal_rows.push(row_html);
    }
  });

  const rows = [
    ...red_rows,
    ...yellow_rows,
    ...tolerance_rows,
    ...normal_rows,
  ].join("\n");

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
    body { font-family: Roboto, -apple-system, BlinkMacSystemFont, Segoe UI, Arial, sans-serif; margin: 24px; font-size: 12px; }
    .table-wrap { overflow-x: auto; width: 100%; }
    table { border-collapse: collapse; width: 100%; min-width: 2200px; }
    th, td { border: 1px solid #ddd; padding: 7px; vertical-align: top; font-size: 12px; }
    th { background: #f6f6f6; text-align: left; font-size: 11px; }
    .col-date { min-width: 130px; white-space: nowrap; }
    .col-id { min-width: 220px; white-space: nowrap; }
    .col-core-prices { min-width: 460px; }
    .row-warn-yellow { background: #fff7cc; }
    .row-warn-red { background: #ffd6d6; }
    .row-warn-tolerance { background: #dde8ff; }
    .muted { color: #777; }
    ul { margin: 0; padding-left: 18px; }
  </style>
</head>
<body>
  <h1>${escape_html(output_title)}</h1>
  <div class="muted">Результатів: ${escape_html(compare_results.length)}</div>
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

module.exports = { render_results_to_html };


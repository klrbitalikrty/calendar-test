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
  const normal_rows = [];

  compare_results.forEach((r) => {
    const core_prices = Array.isArray(r.corePrices) ? r.corePrices : [];

    const core_prices_items = core_prices.length
      ? core_prices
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

    let row_class = "";
    if (equal_any === true && equal_lowest === false) {
      row_class = "row-warn-yellow";
    } else if (equal_any === false && equal_lowest === false) {
      row_class = "row-warn-red";
    }

    const core_prices_html = `<ul>${core_prices_items}</ul>`;

    const row_html = `<tr class="${row_class}">
<td title="${escape_html(day)}">${escape_html(day_text)}</td>
<td>${escape_html(name)}</td>
<td>${escape_html(calendar_price)}</td>
<td>${escape_html(lowest_price)}</td>
<td>${escape_html(equal_lowest)}</td>
<td>${escape_html(equal_any)}</td>
<td>${core_prices_html}</td>
</tr>`;

    if (row_class === "row-warn-red") {
      red_rows.push(row_html);
    } else if (row_class === "row-warn-yellow") {
      yellow_rows.push(row_html);
    } else {
      normal_rows.push(row_html);
    }
  });

  const rows = [...red_rows, ...yellow_rows, ...normal_rows].join("\n");

  return `<!doctype html>
<html lang="uk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape_html(output_title)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Arial, sans-serif; margin: 24px; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid #ddd; padding: 8px; vertical-align: top; }
    th { background: #f6f6f6; text-align: left; }
    .row-warn-yellow { background: #fff7cc; }
    .row-warn-red { background: #ffd6d6; }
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
  <table>
    <thead>
      <tr>
        <th>Дата</th>
        <th>Route name</th>
        <th>Calendar price</th>
        <th>Lowest price</th>
        <th>Equal lowest</th>
        <th>Equal any</th>
        <th>Core prices</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>
</body>
</html>`;
}

module.exports = { render_results_to_html };


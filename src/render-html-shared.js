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

const DETAIL_PAGE_STYLES = `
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
    a.back { display: inline-block; margin-bottom: 16px; }
`;

module.exports = {
  escape_html,
  format_day_uk,
  DETAIL_PAGE_STYLES,
};

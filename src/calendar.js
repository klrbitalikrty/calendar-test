const fs = require("fs");
const path = require("path");

const { Config } = require("./config");
const { Iterator } = require("./iterator");
const { MsApi } = require("./ms-api");
const { CoreApi } = require("./core-api");
const { CoreApiCache } = require("./core-api-cache");
const { ResultsModel } = require("./models/results.model");
const { render_route_detail_page } = require("./render-route-detail");
const { render_index_page } = require("./render-index");
const {
  group_results_by_route_key,
  sanitize_route_filename,
} = require("./utils/route-utils");

class CalendarPrices {
  _ms_api = null;
  _config = null;
  _core_api = null;
  _core_api_cache = null;

  constructor() {}

  async test() {
    await this._init();

    const iterator = new Iterator(this._config, this._ms_api, this._core_api);

    const key = this._config.getOption("key");
    const results = key ? await iterator.iterateByKey(key) : null;
    const results_model = results ? results : await iterator.iterateAll();

    const package_root = path.resolve(__dirname, "..");
    const output_dir = path.join(package_root, "output");
    const routes_dir = path.join(output_dir, "routes");

    if (key) {
      const compare_results = results_model.get_valid_results();
      const output_title = `Calendar prices results (${key})`;
      const html = render_route_detail_page({
        compare_results,
        output_title,
        back_href: null,
      });
      const output_path = path.join(package_root, `results_${key}.html`);
      fs.writeFileSync(output_path, html, "utf8");
      return;
    }

    fs.mkdirSync(routes_dir, { recursive: true });

    const compare_results = results_model.get_valid_results();
    const grouped = group_results_by_route_key(compare_results);

    const index_html = render_index_page(results_model, grouped);
    fs.writeFileSync(path.join(output_dir, "index.html"), index_html, "utf8");

    for (const [route_key, route_results] of grouped) {
      const sorted = [...route_results].sort((a, b) =>
        String(a?.day ?? "").localeCompare(String(b?.day ?? "")),
      );
      const sub_model = new ResultsModel(sorted);
      const route_name = sorted[0]?.name || route_key;
      const output_title = `${route_name} (${route_key})`;
      const html = render_route_detail_page({
        compare_results: sorted,
        output_title,
        qual_any_stats: sub_model.get_qual_any_stats(),
        qual_lowest_stats: sub_model.get_qual_lowest_stats(),
        back_href: "../index.html",
      });
      const file_name = `${sanitize_route_filename(route_key)}.html`;
      fs.writeFileSync(path.join(routes_dir, file_name), html, "utf8");
    }
  }

  async _init() {
    this._config = new Config();
    this._ms_api = new MsApi(this._config.get("MS_API_URL"));
    const redis_url = this._config.get("REDIS_URL", null);
    const ttl_seconds = this._config.get("CORE_API_CACHE_TTL_SECONDS", 60);
    this._core_api_cache = new CoreApiCache(redis_url, ttl_seconds);
    await this._core_api_cache.init();

    const clear_cache = this._config.getOption("clear-cache", false) === true;
    if (clear_cache) {
      await this._core_api_cache.clear_all();
    }
    this._core_api = new CoreApi(this._config.get("CORE_API_URL"), this._core_api_cache);
  }
}

(async () => {
  const calendarPrices = new CalendarPrices();
  try {
    await calendarPrices.test();
  } catch (err) {
    console.error(err);
    process.exit(1);
  } finally {
    try {
      await calendarPrices._core_api_cache?.close?.();
    } catch (err) {}
  }
})();

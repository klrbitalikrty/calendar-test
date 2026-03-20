const fs = require("fs");
const path = require("path");

const { Config } = require("./config");
const { Iterator } = require("./iterator");
const { MsApi } = require("./ms-api");
const { CoreApi } = require("./core-api");

const { render_results_to_html } = require("./render-results");

class CalendarPrices {
  _ms_api = null;
  _config = null;
  _core_api = null;

  constructor() {}

  async test() {
    await this._init();

    const iterator = new Iterator(this._config, this._ms_api, this._core_api);

    const key = this._config.getOption("key");
    const results = key ? await iterator.iterateByKey(key) : null;
    const results_model = results ? results : await iterator.iterateAll();

    const output_file = key ? `results_${key}.html` : "results.html";
    const output_path = path.resolve(__dirname, "..", output_file);
    const output_title = key
      ? `Calendar prices results (${key})`
      : "Calendar prices results";

    const html = render_results_to_html(results_model, output_title);
    fs.writeFileSync(output_path, html, "utf8");
  }

  async _init() {
    this._config = new Config();
    this._ms_api = new MsApi(this._config.get("MS_API_URL"));
    this._core_api = new CoreApi(this._config.get("CORE_API_URL"));
  }
}

(async () => {
  const calendarPrices = new CalendarPrices();
  try {
    await calendarPrices.test();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
})();

const dotenv = require("dotenv");
const { join } = require("path");
const { cwd } = require("process");
const commandLineArgs = require("command-line-args");
const options = commandLineArgs([
  { name: "key", alias: "k", type: String },
  { name: "iterations", type: Number },
  { name: "day-step", type: Number },
  { name: "clear-cache", type: Boolean },
]);

class Config {
  pairsConfig = null;
  constructor() {
    this._init();
  }

  _config = null;

  _init() {
    const mod = process.env.MOD || "";

    dotenv.config({ path: join(cwd(), `${mod}.env`) });

    this._config = process.env;
  }

  get(key, defaultValue = null) {
    return this._config[key] || defaultValue;
  }

  getOption(key, defaultValue = null) {
    const value = options[key];
    return value !== undefined ? value : defaultValue;
  }

  getPairs() {
    if (this.pairsConfig) {
      return this.pairsConfig;
    }
    const mod = process.env.MOD || "";

    const pathConfig = join(cwd(), `configs/${mod}.config.js`);
    const config = require(pathConfig);
    this.pairsConfig = config.citiesPairs;
    return this.pairsConfig;
  }
}

module.exports = { Config };

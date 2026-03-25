# AGENTS.md

## Project Purpose

`calendar-prices` is a Node.js script utility that compares:
- prices from MS calendar endpoint (`/v1/search/price-calendar`)
- prices from Core booking search endpoint (`/api/booking/search`)

and generates an HTML report with comparison quality metrics.

Main output:
- full run (no `--key`): `output/index.html` (список маршрутів зі статистикою) та
  `output/routes/<key>.html` (деталі по днях для кожного унікального `key`)
- single route (`--key` / `-k`): один файл `results_<key>.html` у корені пакета

У `configs/*.config.js` поле `key` у кожної пари має бути **унікальним** (воно ж потрапляє в `routeKey` і в ім’я файлу).

## Tech Stack

- Node.js (CommonJS, no TypeScript)
- `axios` for HTTP
- `date-fns` for date formatting
- `dotenv` for env loading
- `command-line-args` for CLI options

## Entry Point And Runtime

Entrypoint: `src/calendar.js`

Startup flow:
1. create `Config`
2. create API clients (`MsApi`, `CoreApi`)
3. create `Iterator`
4. run:
   - `iterateByKey(key)` when `--key/-k` provided
   - otherwise `iterateAll()`
5. render HTML (`render_index_page` + `render_route_detail_page`, або для
   `--key` лише детальна сторінка)
6. write files: `output/` (+ `results_<key>.html` при `--key`)

NPM scripts:
- `pnpm start` -> `node src/calendar.js`
- `pnpm start:dev` -> `MOD=dev node src/calendar.js`
- `pnpm start:prod` -> `MOD=prod node src/calendar.js`

## Configuration

`src/config.js` resolves runtime config by `MOD`:
- env file: `<cwd>/<MOD>.env` (example: `dev.env`, `prod.env`)
- pairs file: `<cwd>/configs/<MOD>.config.js`

CLI options:
- `--key` / `-k` limits run to one pair by `pair.key`
- `--iterations` sets how many date points are checked per route
- `--day-step` sets day interval between checks

Defaults:
- `iterations=12`
- `day-step=3`

Examples:
- `pnpm start:dev -- --iterations 20 --day-step 1`
- `pnpm start:dev -- --key lviv-kyiv --iterations 8 --day-step 2`

Expected env keys:
- `MS_API_URL`
- `CORE_API_URL`

## Core Data Flow (Important)

### 1) Fetch calendar prices

`src/ms-api.js`:
- GET `/v1/search/price-calendar`
- params:
  - `origin_city_id`
  - `destination_city_id`
  - `date_from`
  - `date_to`
  - `currency` (can be undefined from caller)
  - `source: "trip-index"`

returns `CalendarModel`.

### 2) Fetch booking search prices

`src/core-api.js`:
- GET `/api/booking/search`
- params:
  - `from_city_id`
  - `to_city_id`
  - `passengers: 1`
  - `departure_date`
  - `currency_id: 1`

returns `SearchModel`.

### 3) Compare per day

`src/iterator.js`:
- date window: now .. now + 30 days
- checks `iterations` points with step `day-step` (starting from
  tomorrow)
- defaults stay `iterations=12`, `day-step=3`
- for each day:
  - get calendar item for date
  - fetch core search prices
  - derive:
    - `equalLowestPrice`
    - `equalAnyPrice`
  - enrich result with metadata:
    - `routeKey`
    - `originCityId`
    - `destinationCityId`
    - `calendarCurrency`
    - `calendarResultId`
    - `coreResultsCount`

Comparison logic:
- `src/utils/price-compare.js`
- result model: `src/models/compare-result.model.js`

### 4) Aggregate and render

- aggregate model: `src/models/results.model.js`
- grouping / кольори рядків: `src/utils/route-utils.js` (`get_result_row_bucket`)
- index (список маршрутів): `src/render-index.js`
- детальна таблиця по днях: `src/render-route-detail.js`
- сумісний враппер: `src/render-results.js` (`render_results_to_html`)
- на детальних сторінках рядки відсортовані за датою (`day`) зростання

## File Map (Where To Edit)

- orchestration: `src/calendar.js`
- iteration strategy: `src/iterator.js`
- MS transport: `src/ms-api.js`
- Core transport: `src/core-api.js`
- report HTML: `src/render-index.js`, `src/render-route-detail.js`,
  `src/render-html-shared.js`, `src/render-results.js`
- metrics aggregation: `src/models/results.model.js`
- route datasets: `configs/*.config.js`
- environment: `dev.env`, `prod.env`

## Known Caveats

- `SearchModel.getPrices()` may return `null` entries for duplicate
  currencies; downstream code already guards for this.
- `iterateByKey` шукає перший збіг по `key`; дублікати `key` у конфігу
  неприпустимі для багатосторінкового звіту.
- `currency` is sent to calendar API, but iterator does not explicitly
  pass it; backend currently tolerates it.
- `configs/.config.js` exists and can be used when `MOD` is empty
  (`pnpm start`), but this is easy to misconfigure.

## Safe Change Strategy For AI Agents

When changing behavior, keep this order:
1. update models/helpers (`src/models`, `src/utils`) if needed
2. update business flow (`src/iterator.js`)
3. update API clients (`src/ms-api.js`, `src/core-api.js`) only for
   transport changes
4. update output (`src/render-index.js`, `src/render-route-detail.js`,
   `src/render-results.js`) last

Before finishing:
1. run `pnpm start:dev -- --key <existing-key>` і перевірити
   `results_<key>.html`
2. або повний прогін без `--key` і перевірити `output/index.html` та
   `output/routes/*.html`
3. validate rendered metrics/columns for changed fields


# App Trading Engine - Engine Only Dashboard

## Description

React/Vite dashboard with a local Node/Express backend API for the App Trading Engine design portfolio. It presents an interactive simulation-only engine for market analysis, signal generation, risk checks, paper simulation, backtesting, performance tracking, configuration, and audit logging.

This is simulation-only. It does not provide financial advice, place real trades, manage real funds, or connect to live exchanges.

This repository is simulation-only and read-only. It does not place trades, does not connect to account APIs, does not manage real funds, and does not automate withdrawals.

## Milestone 4 - Frontend to Backend API Integration

The frontend now checks the local backend at `http://127.0.0.1:4000` on page load. If `/api/health` responds, dashboard actions use the backend API. If the backend is offline, the dashboard automatically remains usable through the existing frontend mock engine service.

The API connection is local-only and simulation-only. The backend binds to `127.0.0.1:4000`, and CORS is limited to:

- `http://127.0.0.1:5173`
- `http://localhost:5173`

## Milestone 5 - Historical Data Import for Backtesting

The dashboard includes a `Historical Data Import` section for local JSON candle imports. Imported datasets are held in backend memory and can be selected for simulation-only backtests. The frontend mock fallback cannot import datasets; the local backend API must be running.

Supported candle format:

```json
{
  "timestamp": "2026-05-20T09:00:00+08:00",
  "open": 3500000,
  "high": 3550000,
  "low": 3480000,
  "close": 3520000,
  "volume": 12.45
}
```

CSV columns:

```csv
timestamp,open,high,low,close,volume
```

Validation rejects empty imports, fewer than 30 valid candles, invalid numeric fields, unsorted timestamps, invalid high/low relationships, negative volume, unknown importer file types, and credential-like fields or values such as API keys, secrets, tokens, passwords, or private keys.

JSON import body:

```json
{
  "symbol": "BTC/PHP",
  "timeframe": "15m",
  "candles": []
}
```

Backtest with an imported dataset:

```json
{
  "symbol": "BTC/PHP",
  "timeframe": "15m",
  "period": "30D",
  "datasetId": "DATASET-..."
}
```

Historical data is for backtesting only. It does not place trades, connect to an exchange, manage funds, use API keys, process deposits or withdrawals, or enable live execution.

## Milestone 6 - Strategy Versioning and Backtest Comparison

The dashboard includes a `Strategy Versioning` comparison section. It loads registered backend strategy versions, lets you multi-select strategies, optionally selects an imported dataset, and compares strategy metrics with rankings, best/worst cards, score explanation, and a metric chart.

Available strategy versions:

- `v1.0` Baseline Rule-Based Strategy - uses the existing signal engine rules.
- `v1.1` Confidence Weighted Strategy - scores RSI, EMA, MACD, volume, and support/resistance alignment.
- `v1.2` Risk Filtered Strategy - adds stricter confidence and volatility filters.
- `v1.3` Stop-Loss / Take-Profit Strategy - adds simulated stop-loss and take-profit exit tracking.

Compare selected strategies:

```json
{
  "strategyIds": ["v1.0", "v1.1", "v1.2", "v1.3"],
  "symbol": "BTC/PHP",
  "timeframe": "15m",
  "period": "30D",
  "datasetId": "DATASET-..."
}
```

If `datasetId` is omitted, strategy backtests use backend mock candles. Strategy comparison is simulation/backtesting only. It does not recommend trades, execute trades, connect to an exchange, or manage funds.

## Milestone 7 - Evaluation Runner, Report Export, and Strategy Tuning Log

The dashboard includes an `Evaluation Runner` section for repeatable simulation-only strategy reviews. It can run strategy comparisons, store evaluation results in backend memory, show evaluation history, export JSON and CSV reports, and keep local tuning notes for a controlled 30-day simulation-only evaluation.

How to run an evaluation:

1. Start the backend at `http://127.0.0.1:4000`.
2. Open the frontend and go to `Evaluation Runner`.
3. Select a symbol, timeframe, period, optional dataset, and strategy versions.
4. Click `Run Evaluation`.

Dataset selection:

- Choose an imported dataset from the dataset selector to evaluate against local historical candles.
- Leave the dataset blank to use backend mock candles.

Strategy version selection:

- Select one or more registered strategy versions: `v1.0`, `v1.1`, `v1.2`, `v1.3`.
- If the backend API receives no `strategyIds`, it evaluates all registered strategies.

Report export:

- Use `Export JSON` to download a full report with evaluation metadata, ranking table, summary, tuning notes, and simulation-only disclaimer.
- Use `Export CSV` to download ranking rows with strategy ID, name, version, signals, win/loss rate, net profit/loss, profit factor, max drawdown, averages, score, rank, and any tuning notes for the evaluation.

Tuning notes:

- Select a strategy inside the selected evaluation.
- Add a local note describing the observed tuning tradeoff.
- Notes are stored in backend memory with `createdBy: LOCAL_USER`.

Evaluation run body:

```json
{
  "symbol": "BTC/PHP",
  "timeframe": "15m",
  "period": "30D",
  "datasetId": "DATASET-...",
  "strategyIds": ["v1.0", "v1.1", "v1.2", "v1.3"],
  "notes": "Initial comparison run"
}
```

Evaluation reports include this warning:

```text
This evaluation is for simulation and backtesting only. It does not provide financial advice, does not place trades, does not connect to an exchange, and does not manage real funds.
```

The Evaluation Runner requires the local backend API. Frontend mock fallback cannot store evaluations.

## Milestone 8 - 30-Day Simulation Study Mode and Daily Evaluation Tracker

The dashboard includes a `30-Day Study Mode` section for controlled daily engine evaluation over a local study period. Study records and day records are stored in backend memory only. The frontend mock fallback cannot store studies.

How to create a study:

1. Start the backend at `http://127.0.0.1:4000`.
2. Open the frontend and go to `Study Mode`.
3. Enter the title, symbol, timeframe, period, optional dataset, strategy versions, duration, and notes.
4. Click `Create Study`.

Study creation body:

```json
{
  "title": "BTC/PHP 30-Day Engine Evaluation",
  "symbol": "BTC/PHP",
  "timeframe": "15m",
  "period": "30D",
  "datasetId": "DATASET-...",
  "strategyIds": ["v1.0", "v1.1", "v1.2", "v1.3"],
  "durationDays": 30,
  "notes": "Controlled simulation-only evaluation."
}
```

Daily workflow:

- `Run Day` runs the existing simulation-only evaluation runner and links its `evaluationId` to that day.
- `Skip Day` marks a day as skipped when no valid local data is available.
- Day notes and study notes can be edited locally.
- Pause, resume, complete, delete, JSON export, and CSV export are available from the study detail view.

Study summary:

- Completed days count days marked `COMPLETED`.
- Skipped days count days marked `SKIPPED`.
- Average win rate and average profit factor are averaged across completed days.
- Worst drawdown is the lowest daily max drawdown among completed days.
- Total signals sums daily simulated signals.
- Risk incident count sums all daily risk incident messages.
- Best strategy overall is the most frequent daily best strategy.

Readiness assessment:

- `NEEDS_MORE_TESTING` when fewer than 30 days are completed.
- `NOT_READY` when a completed study has average profit factor below 1, average win rate below 50, or worst drawdown below -15.
- `PROMISING_FOR_REVIEW` only when at least 30 days are completed, average profit factor is at least 1.2, average win rate is at least 55, and worst drawdown is at least -10.

Study reports never approve real trading. `PROMISING_FOR_REVIEW` means continued review in simulation only.

Study exports:

- JSON export returns the study, day records, summary, recommendation, disclaimer, and export timestamp.
- CSV export returns day number, date, status, evaluation ID, best/worst strategy, score, win rate, profit factor, drawdown, signals, risk incidents, and notes.

Study Mode is simulation-only. It does not provide financial advice, place real trades, manage real funds, connect to live exchanges, store API keys or credentials, automate buy/sell transactions, process withdrawals, or provide guaranteed profit claims.

## Milestone 10 - Read-Only Online Market Data Integration

The backend now includes a read-only market data connector for analysis, charting, simulation, and backtesting. The default mode is `MOCK_ONLY`; online market data must be explicitly enabled through environment configuration and the local market-data mode endpoint.

Market data modes:

- `MOCK_ONLY` uses bundled mock candles and prices.
- `ONLINE_READ_ONLY` may fetch public online crypto price/candle data and cache responses.
- `OFFLINE_CACHE` uses locally cached market data and falls back to mock data when cache is empty.

Read-only market data endpoints:

- `GET /api/market-data/status`
- `GET /api/market-data/price?symbol=BTC`
- `GET /api/market-data/candles?symbol=BTC&timeframe=15m&limit=100`
- `POST /api/market-data/sync`
- `GET /api/market-data/cache`
- `POST /api/market-data/mode`

Engine analyze/backtest requests may optionally include:

```json
{
  "symbol": "BTC/PHP",
  "timeframe": "15m",
  "marketDataSource": "MOCK"
}
```

Allowed `marketDataSource` values are `MOCK`, `ONLINE_READ_ONLY`, and `CACHE`. If online data fails, the engine falls back to cache, then mock data, and returns a warning in the response.

Safety notes:

- Real online data is allowed only for read-only analysis, charting, simulation, and backtesting.
- This does not enable live trading.
- This does not store exchange credentials or API keys.
- This does not connect to account, order, custody, deposit, withdrawal, KYC, or authenticated trading APIs.
- Free public APIs may have rate limits, and the backend enforces a minimum refresh interval to reduce repeated provider calls.
- The data source may differ from the actual PDAX trading price.
- Mock and cache fallback remain available.

## Install

Frontend:

```bash
npm install
```

Backend:

```bash
cd backend
npm install
```

## Run

Frontend:

```bash
npm run dev
```

Frontend URL: `http://127.0.0.1:5173/`

Backend:

```bash
npm run dev:backend
```

Or:

```bash
cd backend
npm run dev
```

Backend API URL: `http://127.0.0.1:4000`

## Build

Frontend:

```bash
npm run build
```

Backend:

```bash
npm run build:backend
```

## Backend Endpoints

- `GET /api/health`
- `POST /api/engine/analyze`
- `POST /api/engine/simulate`
- `POST /api/engine/backtest`
- `GET /api/historical/templates/csv`
- `POST /api/historical/import/json`
- `GET /api/historical/datasets`
- `GET /api/historical/datasets/:datasetId`
- `DELETE /api/historical/datasets/:datasetId`
- `GET /api/strategies`
- `GET /api/strategies/:strategyId`
- `POST /api/strategies/backtest`
- `POST /api/strategies/compare`
- `POST /api/strategies/compare-all`
- `POST /api/evaluations/run`
- `GET /api/evaluations`
- `GET /api/evaluations/:evaluationId`
- `DELETE /api/evaluations/:evaluationId`
- `GET /api/evaluations/:evaluationId/export/json`
- `GET /api/evaluations/:evaluationId/export/csv`
- `POST /api/evaluations/:evaluationId/tuning-notes`
- `GET /api/evaluations/:evaluationId/tuning-notes`
- `POST /api/studies`
- `GET /api/studies`
- `GET /api/studies/:studyId`
- `POST /api/studies/:studyId/run-day`
- `POST /api/studies/:studyId/skip-day`
- `PUT /api/studies/:studyId/notes`
- `PUT /api/studies/:studyId/day/:dayNumber/notes`
- `POST /api/studies/:studyId/pause`
- `POST /api/studies/:studyId/resume`
- `POST /api/studies/:studyId/complete`
- `DELETE /api/studies/:studyId`
- `GET /api/studies/:studyId/export/json`
- `GET /api/studies/:studyId/export/csv`
- `GET /api/market-data/status`
- `GET /api/market-data/price`
- `GET /api/market-data/candles`
- `POST /api/market-data/sync`
- `GET /api/market-data/cache`
- `POST /api/market-data/mode`
- `GET /api/engine/config`
- `PUT /api/engine/config`
- `GET /api/engine/audit`
- `POST /api/engine/kill-switch`
- `POST /api/engine/reset`

## Fallback Mock Mode

If the backend is offline, the dashboard displays `Frontend Mock Fallback` and continues using `src/services/mockEngineService.ts`. Analysis, simulation, backtest, kill switch, reset, and local audit log behavior remain available in mock mode.

## Safety Restrictions

- Simulation-only engine mode.
- GitHub Pages hosting is static dashboard hosting only.
- GitHub Actions collection is scheduled read-only market data collection only.
- Mock market data by default, with optional read-only online market data for analysis/simulation only.
- No financial advice.
- No real trading execution.
- No live exchange connection.
- No wallet custody.
- No deposits or withdrawals.
- No KYC flow.
- No API keys, credentials, tokens, client secrets, or passwords in source code.
- No withdrawal automation.
- No stealth, concealment, evasion, firewall bypass, process disguise, log suppression, or monitoring avoidance behavior.
- Audit logs remain visible and are not suppressed.
- Kill switch disables simulation decisions and blocks backend paper simulation.
- Evaluation reports must not claim guaranteed profit or guarantee any strategy.
- Evaluation endpoints store only local simulation results and local tuning notes in memory.
- Study Mode must not claim guaranteed profit or approve real trading.
- Study endpoints store local simulation study records in memory only.

## Company Server Warning

This app is for private development and simulation only. It must not be deployed to company-owned servers without IT/admin approval. If hosted on a company server, the application must be registered, approved, and monitored according to company IT/security policy.

Normal IT monitoring and audit logging must not be bypassed.

## Environment

Use `.env.example` as a placeholder template only. Do not add real secrets, exchange credentials, tokens, passwords, or API keys.

```bash
VITE_ENGINE_API_URL=http://127.0.0.1:4000
VITE_APP_MODE=development
VITE_ENGINE_MODE=SIMULATION_ONLY
VITE_ENABLE_LIVE_TRADING=false
VITE_ENABLE_WITHDRAWALS=false
MARKET_DATA_MODE=MOCK_ONLY
ENABLE_ONLINE_MARKET_DATA=false
ENABLE_LIVE_TRADING=false
ENABLE_WITHDRAWALS=false
EXCHANGE_CONNECTION_ENABLED=false
```

## Packaging Reminder

Do not commit or package `node_modules`. Do not modify files inside `node_modules`.

## Milestone 10 - Free GitHub Online Dashboard and Scheduled Read-Only Market Data Collection

Milestone 10 adds a free online dashboard path using GitHub Pages and scheduled read-only market data collection using GitHub Actions. The frontend remains a static Vite build. The collector writes public JSON files under `public/data/` and does not use exchange credentials, account APIs, trading endpoints, order placement, wallet custody, deposits, withdrawals, or KYC flows.

GitHub Pages:

- Hosts the static dashboard from the generated `dist` folder.
- Uses `.github/workflows/deploy-pages.yml`.
- Runs on pushes to `main` and can be started manually with `workflow_dispatch`.
- Builds with `GITHUB_PAGES=true npm run build`, which sets the Vite base path for a GitHub repository site.
- Does not expose backend API secrets and does not require an always-running backend.

GitHub Actions collector:

- Uses `.github/workflows/collect-market-data.yml`.
- Runs manually with `workflow_dispatch`.
- Runs on the schedule `*/30 * * * *`, which is every 30 minutes.
- Executes `node scripts/collectMarketData.js`.
- Fetches public CoinGecko BTC/PHP reference data only.
- Falls back to mock read-only data if the public fetch fails.
- Commits only changed `public/data/*.json` files with the message `data: update read-only market data`.

Public JSON files:

- `public/data/latest-market.json`
- `public/data/candles-btc-php.json`
- `public/data/collector-status.json`

Dashboard behavior:

- `src/services/publicMarketDataService.ts` reads those JSON files through the active Vite base path, so local development and GitHub Pages both work.
- `src/components/OnlineCollectedDataPanel.tsx` displays online dashboard status, latest collected price, data source, last collected timestamp, collector status, fallback status, candle count, and a refresh button.
- The Market Data screen includes a display data source selector with `Local Mock`, `Imported Dataset`, and `GitHub Collected Read-Only Data`. GitHub collected data is display-only and cannot trigger real trading.

Enable GitHub Pages:

1. Push the repository to GitHub.
2. In GitHub, open `Settings` -> `Pages`.
3. Set `Source` to `GitHub Actions`.
4. Run `Deploy GitHub Pages Dashboard` manually or push to `main`.
5. Open the Pages URL shown by the workflow deployment output.

Run the collector manually:

1. Open the repository on GitHub.
2. Go to `Actions`.
3. Select `Collect Read-Only Market Data`.
4. Choose `Run workflow`.
5. Confirm that the workflow updates the JSON files in `public/data/`.

Free-tier note:

- GitHub Pages is static hosting only.
- GitHub Actions provides scheduled jobs within GitHub's free-tier limits for eligible repositories.
- No paid server or always-running backend is required for the online dashboard and public JSON collector.

Safety notes:

- This project does not provide financial advice.
- This project does not place real trades.
- This project does not connect to account APIs.
- This project does not manage real funds.
- This project does not automate withdrawals.
- Do not put API keys in frontend code.
- If any API key is ever needed, use GitHub Actions Secrets only.
- CoinGecko public market reference data may not match official PDAX execution prices.

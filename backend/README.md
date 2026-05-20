# App Trading Engine Backend - Local Engine API

## Description

Local Node.js/Express TypeScript API for the App Trading Engine. It provides mock market analysis, signal generation, risk checks, paper simulation, backtesting, historical data import, strategy versioning, strategy comparison, configuration, kill-switch, reset, and audit log endpoints.

This backend is simulation-only. It does not provide financial advice, place real trades, manage real funds, or connect to live exchanges.

## Install

```bash
npm install
```

## Run

```bash
npm run dev
```

The backend binds to `http://127.0.0.1:4000` by default.

## Build

```bash
npm run build
npm start
```

## Milestone 5 - Historical Data Import for Backtesting

Historical data import is for simulation/backtesting only. Imported datasets are stored in memory and are never used for live trading, exchange connectivity, wallet custody, deposits, withdrawals, or real order execution.

Supported candle:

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

Import JSON:

```bash
curl -X POST http://127.0.0.1:4000/api/historical/import/json \
  -H "Content-Type: application/json" \
  -d "{\"symbol\":\"BTC/PHP\",\"timeframe\":\"15m\",\"candles\":[]}"
```

Run backtest with imported data:

```bash
curl -X POST http://127.0.0.1:4000/api/engine/backtest \
  -H "Content-Type: application/json" \
  -d "{\"symbol\":\"BTC/PHP\",\"timeframe\":\"15m\",\"period\":\"30D\",\"datasetId\":\"DATASET-...\"}"
```

Validation rejects empty imports, fewer than 30 valid candles, invalid numeric fields, unsorted timestamps, invalid high/low relationships, negative volume, and unknown file types in importer helpers.

Credential-like fields or values are rejected during import. Do not include API keys, tokens, secrets, passwords, private keys, exchange credentials, or wallet credentials in historical data payloads.

Imported datasets are in-memory only. Files under `backend/data/imports/` are ignored except `.gitkeep`; do not commit uploaded datasets.

## Milestone 6 - Strategy Versioning and Backtest Comparison

Strategy versioning is simulation/backtesting only. It does not provide financial advice, place real orders, connect to exchanges, manage funds, or automate buy/sell transactions.

Registered strategies:

- `v1.0` Baseline Rule-Based Strategy - uses the existing signal engine rules.
- `v1.1` Confidence Weighted Strategy - scores RSI, EMA, MACD, volume, and support/resistance alignment.
- `v1.2` Risk Filtered Strategy - adds stricter confidence and volatility filters.
- `v1.3` Stop-Loss / Take-Profit Strategy - adds simulated stop-loss and take-profit exit tracking.

Run a strategy backtest:

```bash
curl -X POST http://127.0.0.1:4000/api/strategies/backtest \
  -H "Content-Type: application/json" \
  -d "{\"strategyId\":\"v1.1\",\"symbol\":\"BTC/PHP\",\"timeframe\":\"15m\",\"period\":\"30D\",\"datasetId\":\"DATASET-...\"}"
```

Compare strategies:

```bash
curl -X POST http://127.0.0.1:4000/api/strategies/compare \
  -H "Content-Type: application/json" \
  -d "{\"strategyIds\":[\"v1.0\",\"v1.1\",\"v1.2\",\"v1.3\"],\"symbol\":\"BTC/PHP\",\"timeframe\":\"15m\",\"period\":\"30D\",\"datasetId\":\"DATASET-...\"}"
```

Compare all strategies:

```bash
curl -X POST http://127.0.0.1:4000/api/strategies/compare-all \
  -H "Content-Type: application/json" \
  -d "{\"symbol\":\"BTC/PHP\",\"timeframe\":\"15m\",\"period\":\"30D\"}"
```

Comparison score is capped from 0 to 100. Win rate contributes 30%, profit factor 25%, max drawdown 25%, and total signal consistency 20%.

## Milestone 7 - Evaluation Runner, Report Export, and Strategy Tuning Log

Evaluation runs are simulation/backtesting only. They wrap the existing strategy comparison engine, store results in memory, export JSON/CSV reports, and keep local tuning notes.

Run an evaluation:

```bash
curl -X POST http://127.0.0.1:4000/api/evaluations/run \
  -H "Content-Type: application/json" \
  -d "{\"symbol\":\"BTC/PHP\",\"timeframe\":\"15m\",\"period\":\"30D\",\"datasetId\":\"DATASET-...\",\"strategyIds\":[\"v1.0\",\"v1.1\",\"v1.2\",\"v1.3\"],\"notes\":\"Initial comparison run\"}"
```

Use an imported dataset by passing `datasetId`. Omit `datasetId` to use backend mock candles. Select specific strategy versions with `strategyIds`; omit `strategyIds` to compare all registered strategies.

List stored evaluations:

```bash
curl http://127.0.0.1:4000/api/evaluations
```

Read one evaluation:

```bash
curl http://127.0.0.1:4000/api/evaluations/EVAL-...
```

Export reports. JSON includes full evaluation metadata, ranking table, summary, disclaimer, and tuning notes. CSV includes ranking rows plus any tuning notes for the evaluation:

```bash
curl http://127.0.0.1:4000/api/evaluations/EVAL-.../export/json
curl http://127.0.0.1:4000/api/evaluations/EVAL-.../export/csv
```

Add a tuning note:

```bash
curl -X POST http://127.0.0.1:4000/api/evaluations/EVAL-.../tuning-notes \
  -H "Content-Type: application/json" \
  -d "{\"strategyId\":\"v1.2\",\"note\":\"Tighter risk filter reduced drawdown but lowered total signal count.\"}"
```

Evaluation reports include evaluation ID, dataset used, symbol, timeframe, period, strategy versions tested, best/worst strategy, ranking table, win rate, profit factor, max drawdown, net profit/loss, total signals, score, tuning notes, and this disclaimer:

```text
This evaluation is for simulation and backtesting only. It does not provide financial advice, does not place trades, does not connect to an exchange, and does not manage real funds.
```

The evaluation module does not provide financial advice, does not place real trades, does not manage real funds, does not connect to live exchanges, and does not contain API keys or credentials.

## Milestone 8 - 30-Day Simulation Study Mode and Daily Evaluation Tracker

Study Mode stores local in-memory study records and planned day records for controlled simulation-only evaluation. It reuses the existing evaluation runner; it does not create live trading, exchange, wallet, deposit, withdrawal, KYC, custody, API-key, or order-execution behavior.

Create a study:

```bash
curl -X POST http://127.0.0.1:4000/api/studies \
  -H "Content-Type: application/json" \
  -d "{\"title\":\"BTC/PHP 30-Day Engine Evaluation\",\"symbol\":\"BTC/PHP\",\"timeframe\":\"15m\",\"period\":\"30D\",\"datasetId\":\"DATASET-...\",\"strategyIds\":[\"v1.0\",\"v1.1\",\"v1.2\",\"v1.3\"],\"durationDays\":30,\"notes\":\"Controlled simulation-only evaluation.\"}"
```

Rules:

- `durationDays` defaults to 30.
- Minimum duration is 7 days.
- Maximum duration is 90 days.
- Missing `strategyIds` uses all registered local strategies.
- Missing `datasetId` uses backend mock candles.

Run or skip a study day:

```bash
curl -X POST http://127.0.0.1:4000/api/studies/STUDY-.../run-day \
  -H "Content-Type: application/json" \
  -d "{\"dayNumber\":1,\"notes\":\"Daily evaluation run.\"}"

curl -X POST http://127.0.0.1:4000/api/studies/STUDY-.../skip-day \
  -H "Content-Type: application/json" \
  -d "{\"dayNumber\":1,\"notes\":\"No valid data available.\"}"
```

Update notes and status:

```bash
curl -X PUT http://127.0.0.1:4000/api/studies/STUDY-.../notes \
  -H "Content-Type: application/json" \
  -d "{\"notes\":\"Updated study observation.\"}"

curl -X PUT http://127.0.0.1:4000/api/studies/STUDY-.../day/1/notes \
  -H "Content-Type: application/json" \
  -d "{\"notes\":\"Day-specific observation.\"}"

curl -X POST http://127.0.0.1:4000/api/studies/STUDY-.../pause
curl -X POST http://127.0.0.1:4000/api/studies/STUDY-.../resume
curl -X POST http://127.0.0.1:4000/api/studies/STUDY-.../complete
```

Export:

```bash
curl http://127.0.0.1:4000/api/studies/STUDY-.../export/json
curl http://127.0.0.1:4000/api/studies/STUDY-.../export/csv
```

Readiness assessment:

- `NEEDS_MORE_TESTING` when fewer than 30 days are completed.
- `NOT_READY` when a completed study has average profit factor below 1, average win rate below 50, or worst drawdown below -15.
- `PROMISING_FOR_REVIEW` only when at least 30 days are completed, average profit factor is at least 1.2, average win rate is at least 55, and worst drawdown is at least -10.

Study reports never approve real trading and never claim guaranteed profit.

## API Endpoints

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
- `GET /api/engine/config`
- `PUT /api/engine/config`
- `GET /api/engine/audit`
- `POST /api/engine/kill-switch`
- `POST /api/engine/reset`

## Safety Restrictions

- Engine mode defaults to `SIMULATION_ONLY`.
- `LIVE_TRADING_ENABLED` must remain `false`.
- `WITHDRAWALS_ENABLED` must remain `false`.
- `EXCHANGE_CONNECTION_ENABLED` must remain `false`.
- Startup is rejected if unsafe live-trading, exchange, or withdrawal flags are enabled.
- No endpoint places a real order.
- No endpoint calls a real exchange.
- No endpoint executes a real buy/sell.
- No endpoint manages real funds.
- No endpoint processes withdrawals.
- No exchange credentials, API keys, tokens, client secrets, or passwords are stored.
- Audit logging remains enabled and visible.
- Evaluation reports do not guarantee profits and do not recommend guaranteed strategies.
- Evaluation storage is local in-memory storage only.
- Study reports do not guarantee profits and do not approve real trading.
- Study storage is local in-memory storage only.

## Company Server Deployment Warning

- This backend is for private development and simulation only.
- Do not deploy to any company-owned server without IT/admin approval.
- Do not expose this backend to the public internet.
- Normal IT monitoring and audit logging must not be bypassed.
- Do not add stealth, concealment, evasion, firewall bypass, process disguise, log suppression, or monitoring avoidance behavior.

## CORS

CORS is restricted to:

- `http://127.0.0.1:5173`
- `http://localhost:5173`

Do not use wildcard CORS for company or production-style environments.

## Frontend Integration

The React dashboard can use this API when it is running at `http://127.0.0.1:4000`. If the API is offline, the frontend falls back to its local mock engine service.

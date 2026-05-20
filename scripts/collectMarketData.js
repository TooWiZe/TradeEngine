import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const DATA_DIR = path.join(process.cwd(), 'public', 'data');
const LATEST_MARKET_PATH = path.join(DATA_DIR, 'latest-market.json');
const CANDLES_PATH = path.join(DATA_DIR, 'candles-btc-php.json');
const STATUS_PATH = path.join(DATA_DIR, 'collector-status.json');

const PROVIDER = 'COINGECKO_READ_ONLY';
const SYMBOL = 'BTC/PHP';
const CURRENCY = 'PHP';

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: {
      accept: 'application/json',
      'user-agent': 'app-trading-engine-read-only-collector'
    }
  });

  if (!response.ok) {
    throw new Error(`Fetch failed: ${response.status} ${response.statusText}`);
  }

  return response.json();
}

function roundPrice(value) {
  return Math.round(Number(value) * 100) / 100;
}

function buildCandlesFromPrices(prices, volumes) {
  const buckets = new Map();

  for (const [timestampMs, price] of prices) {
    const bucketStartMs = Math.floor(timestampMs / (15 * 60 * 1000)) * 15 * 60 * 1000;
    const key = String(bucketStartMs);
    const bucket = buckets.get(key) ?? {
      timestamp: new Date(bucketStartMs).toISOString(),
      open: Number(price),
      high: Number(price),
      low: Number(price),
      close: Number(price),
      volume: 0,
      source: 'READ_ONLY'
    };

    bucket.high = Math.max(bucket.high, Number(price));
    bucket.low = Math.min(bucket.low, Number(price));
    bucket.close = Number(price);
    buckets.set(key, bucket);
  }

  for (const [timestampMs, volume] of volumes ?? []) {
    const bucketStartMs = Math.floor(timestampMs / (15 * 60 * 1000)) * 15 * 60 * 1000;
    const bucket = buckets.get(String(bucketStartMs));
    if (bucket) {
      bucket.volume = roundPrice(volume);
    }
  }

  return Array.from(buckets.values())
    .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
    .slice(-96)
    .map((candle) => ({
      ...candle,
      open: roundPrice(candle.open),
      high: roundPrice(candle.high),
      low: roundPrice(candle.low),
      close: roundPrice(candle.close)
    }));
}

function buildMockFallback(now) {
  const base = 3500000;
  const candles = Array.from({ length: 32 }, (_, index) => {
    const timestamp = new Date(now.getTime() - (31 - index) * 15 * 60 * 1000).toISOString();
    const movement = Math.sin(index / 3) * 25000;
    const open = base + movement;
    const close = open + Math.cos(index / 2) * 9000;
    return {
      timestamp,
      open: roundPrice(open),
      high: roundPrice(Math.max(open, close) + 7000),
      low: roundPrice(Math.min(open, close) - 7000),
      close: roundPrice(close),
      volume: 0,
      source: 'MOCK_FALLBACK_READ_ONLY'
    };
  });

  return {
    price: candles[candles.length - 1].close,
    candles
  };
}

async function collect() {
  const now = new Date();
  const nowIso = now.toISOString();

  try {
    // CoinGecko public market endpoints are read-only references and may not match PDAX execution prices.
    const [latest, chart] = await Promise.all([
      fetchJson('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=php'),
      fetchJson('https://api.coingecko.com/api/v3/coins/bitcoin/market_chart?vs_currency=php&days=1')
    ]);

    const price = Number(latest?.bitcoin?.php);
    const candles = buildCandlesFromPrices(chart?.prices ?? [], chart?.total_volumes ?? []);

    if (!Number.isFinite(price) || candles.length === 0) {
      throw new Error('CoinGecko response did not include usable BTC/PHP price data.');
    }

    return {
      latestMarket: {
        symbol: SYMBOL,
        source: PROVIDER,
        price: roundPrice(price),
        currency: CURRENCY,
        lastUpdated: nowIso,
        simulationOnly: true,
        readOnly: true,
        warning: 'Read-only market reference only. Not an official execution price.'
      },
      candlesData: {
        symbol: SYMBOL,
        timeframe: '15m',
        source: PROVIDER,
        candles,
        lastUpdated: nowIso,
        simulationOnly: true,
        readOnly: true
      },
      status: {
        status: 'SUCCESS',
        lastRun: nowIso,
        provider: PROVIDER,
        fallbackUsed: false,
        message: 'Read-only market data updated.',
        simulationOnly: true,
        readOnly: true
      }
    };
  } catch (error) {
    const fallback = buildMockFallback(now);
    const message = error instanceof Error ? error.message : 'Unknown collector failure.';

    return {
      latestMarket: {
        symbol: SYMBOL,
        source: 'MOCK_FALLBACK_READ_ONLY',
        price: fallback.price,
        currency: CURRENCY,
        lastUpdated: nowIso,
        simulationOnly: true,
        readOnly: true,
        warning: 'Read-only mock fallback used because public market data fetch failed.',
        message
      },
      candlesData: {
        symbol: SYMBOL,
        timeframe: '15m',
        source: 'COINGECKO_READ_ONLY_OR_MOCK_FALLBACK',
        candles: fallback.candles,
        lastUpdated: nowIso,
        simulationOnly: true,
        readOnly: true
      },
      status: {
        status: 'FAILED_WITH_FALLBACK',
        lastRun: nowIso,
        provider: PROVIDER,
        fallbackUsed: true,
        message: `Read-only fallback market data written. ${message}`,
        simulationOnly: true,
        readOnly: true
      }
    };
  }
}

const result = await collect();
await mkdir(DATA_DIR, { recursive: true });
await Promise.all([
  writeFile(LATEST_MARKET_PATH, `${JSON.stringify(result.latestMarket, null, 2)}\n`),
  writeFile(CANDLES_PATH, `${JSON.stringify(result.candlesData, null, 2)}\n`),
  writeFile(STATUS_PATH, `${JSON.stringify(result.status, null, 2)}\n`)
]);

console.log(result.status.message);

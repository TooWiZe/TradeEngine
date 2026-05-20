import type { MarketDataCandle, MarketDataPrice } from './marketDataTypes.js';

const COINGECKO_BASE_URL = 'https://api.coingecko.com/api/v3';

const coinMap: Record<string, string> = {
  BTC: 'bitcoin',
  ETH: 'ethereum',
  SOL: 'solana'
};

function toCoinId(symbol: string) {
  const base = symbol.toUpperCase().split('/')[0];
  return coinMap[base] ?? base.toLowerCase();
}

async function readJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`CoinGecko public market data request failed with ${response.status}.`);
  }

  return (await response.json()) as T;
}

export async function fetchCoingeckoPrice(symbol: string): Promise<MarketDataPrice> {
  const coinId = toCoinId(symbol);
  const data = await readJson<Record<string, { usd: number }>>(
    `${COINGECKO_BASE_URL}/simple/price?ids=${encodeURIComponent(coinId)}&vs_currencies=usd`
  );
  const price = data[coinId]?.usd;
  if (!Number.isFinite(price)) {
    throw new Error('CoinGecko price response did not include a numeric USD price.');
  }

  return {
    symbol,
    price,
    source: 'COINGECKO_PUBLIC',
    timestamp: new Date().toISOString(),
    simulationOnly: true
  };
}

export async function fetchCoingeckoCandles(symbol: string, timeframe: string, limit: number): Promise<MarketDataCandle[]> {
  const coinId = toCoinId(symbol);
  const data = await readJson<{ prices: [number, number][]; total_volumes: [number, number][] }>(
    `${COINGECKO_BASE_URL}/coins/${encodeURIComponent(coinId)}/market_chart?vs_currency=usd&days=1`
  );
  const prices = data.prices.slice(-Math.min(Math.max(limit, 1), 288));

  return prices.map(([timestamp, close], index) => {
    const previousClose = prices[index - 1]?.[1] ?? close;
    const volume = data.total_volumes.find((item) => item[0] === timestamp)?.[1] ?? 0;

    return {
      timestamp: new Date(timestamp).toISOString(),
      open: previousClose,
      high: Math.max(previousClose, close),
      low: Math.min(previousClose, close),
      close,
      volume,
      source: 'COINGECKO_PUBLIC',
      symbol,
      timeframe
    };
  });
}

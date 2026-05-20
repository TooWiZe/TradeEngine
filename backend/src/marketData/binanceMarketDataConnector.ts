import type { MarketDataCandle, MarketDataPrice } from './marketDataTypes.js';

const BINANCE_BASE_URL = 'https://api.binance.com';

const timeframeMap: Record<string, string> = {
  '1m': '1m',
  '5m': '5m',
  '15m': '15m',
  '30m': '30m',
  '1h': '1h',
  '4h': '4h',
  '1d': '1d'
};

function toBinanceSymbol(symbol: string) {
  const base = symbol.toUpperCase().split('/')[0];
  return `${base}USDT`;
}

function normalizeLimit(limit: number) {
  return Math.min(Math.max(Math.trunc(limit), 1), 500);
}

async function readJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Binance public market data request failed with ${response.status}.`);
  }

  return (await response.json()) as T;
}

export async function fetchBinancePrice(symbol: string): Promise<MarketDataPrice> {
  const binanceSymbol = toBinanceSymbol(symbol);
  const data = await readJson<{ price: string }>(
    `${BINANCE_BASE_URL}/api/v3/ticker/price?symbol=${encodeURIComponent(binanceSymbol)}`
  );

  return {
    symbol,
    price: Number(data.price),
    source: 'BINANCE_PUBLIC',
    timestamp: new Date().toISOString(),
    simulationOnly: true
  };
}

export async function fetchBinanceCandles(symbol: string, timeframe: string, limit: number): Promise<MarketDataCandle[]> {
  const interval = timeframeMap[timeframe.toLowerCase()] ?? '15m';
  const binanceSymbol = toBinanceSymbol(symbol);
  const data = await readJson<unknown[][]>(
    `${BINANCE_BASE_URL}/api/v3/klines?symbol=${encodeURIComponent(binanceSymbol)}&interval=${encodeURIComponent(
      interval
    )}&limit=${normalizeLimit(limit)}`
  );

  return data.map((item) => ({
    timestamp: new Date(Number(item[0])).toISOString(),
    open: Number(item[1]),
    high: Number(item[2]),
    low: Number(item[3]),
    close: Number(item[4]),
    volume: Number(item[5]),
    source: 'BINANCE_PUBLIC',
    symbol,
    timeframe
  }));
}

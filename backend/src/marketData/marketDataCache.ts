import type {
  MarketDataCacheEntry,
  MarketDataCacheSummary,
  MarketDataCandle,
  MarketDataPrice,
  MarketDataProvider
} from './marketDataTypes.js';

const cache = new Map<string, MarketDataCacheEntry>();

function cacheKey(symbol: string, timeframe: string) {
  return `${symbol.toUpperCase()}::${timeframe}`;
}

export function getCachedEntry(symbol: string, timeframe: string) {
  return cache.get(cacheKey(symbol, timeframe));
}

export function setCachedCandles(input: {
  symbol: string;
  timeframe: string;
  provider: MarketDataProvider;
  candles: MarketDataCandle[];
  fallbackReason?: string;
}) {
  const existing = getCachedEntry(input.symbol, input.timeframe);
  const entry: MarketDataCacheEntry = {
    symbol: input.symbol,
    timeframe: input.timeframe,
    provider: input.provider,
    candles: input.candles,
    price: existing?.price,
    lastFetchedAt: new Date().toISOString(),
    fallbackReason: input.fallbackReason
  };

  cache.set(cacheKey(input.symbol, input.timeframe), entry);
  return entry;
}

export function setCachedPrice(symbol: string, timeframe: string, price: MarketDataPrice, fallbackReason?: string) {
  const existing = getCachedEntry(symbol, timeframe);
  const entry: MarketDataCacheEntry = {
    symbol,
    timeframe,
    provider: price.source,
    candles: existing?.candles ?? [],
    price,
    lastFetchedAt: new Date().toISOString(),
    fallbackReason
  };

  cache.set(cacheKey(symbol, timeframe), entry);
  return entry;
}

export function getCacheSummary(): MarketDataCacheSummary {
  const entries = [...cache.values()].map((entry) => ({
    symbol: entry.symbol,
    timeframe: entry.timeframe,
    provider: entry.provider,
    lastFetchedAt: entry.lastFetchedAt,
    candleCount: entry.candles.length,
    latestClose: entry.candles.at(-1)?.close ?? entry.price?.price,
    fallbackReason: entry.fallbackReason
  }));

  const lastFetchedAt = entries
    .map((entry) => entry.lastFetchedAt)
    .sort()
    .at(-1);

  return {
    entries,
    entryCount: entries.length,
    lastFetchedAt,
    cacheStatus: entries.length > 0 ? 'READY' : 'EMPTY'
  };
}

export function isRefreshTooSoon(symbol: string, timeframe: string, minimumRefreshIntervalMs: number) {
  const entry = getCachedEntry(symbol, timeframe);
  if (!entry) return false;

  return Date.now() - new Date(entry.lastFetchedAt).getTime() < minimumRefreshIntervalMs;
}

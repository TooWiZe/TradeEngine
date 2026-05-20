import { addAuditLog } from '../audit/auditLogger.js';
import { mockCandles } from '../data/mockCandles.js';
import type { Candle } from '../types/engine.js';
import { fetchBinanceCandles, fetchBinancePrice } from './binanceMarketDataConnector.js';
import { fetchCoingeckoCandles, fetchCoingeckoPrice } from './coingeckoConnector.js';
import { marketDataConfig, setMarketDataMode } from './marketDataConfig.js';
import {
  getCachedEntry,
  getCacheSummary,
  isRefreshTooSoon,
  setCachedCandles,
  setCachedPrice
} from './marketDataCache.js';
import type {
  EngineMarketDataSource,
  MarketDataCandle,
  MarketDataFetchResult,
  MarketDataMode,
  MarketDataPrice,
  MarketDataStatus
} from './marketDataTypes.js';

const defaultSymbol = 'BTC/PHP';
const defaultTimeframe = '15m';

function audit(symbol: string, event: string, details: string, status: 'success' | 'warning' | 'error' | 'info') {
  addAuditLog({
    type: 'market-data',
    symbol,
    event,
    details,
    status
  });
}

function normalizeSymbol(symbol?: string) {
  if (!symbol || typeof symbol !== 'string') return defaultSymbol;
  const upper = symbol.trim().toUpperCase();
  return upper.includes('/') ? upper : `${upper}/PHP`;
}

function mockMarketCandles(symbol: string, timeframe: string, limit: number): MarketDataCandle[] {
  return mockCandles.slice(-Math.min(Math.max(limit, 1), mockCandles.length)).map((candle) => ({
    ...candle,
    source: 'MOCK',
    symbol,
    timeframe
  }));
}

function mockMarketPrice(symbol: string, timeframe: string, warning?: string): MarketDataPrice {
  const price = getCachedEntry(symbol, timeframe)?.candles.at(-1)?.close ?? mockCandles.at(-1)?.close ?? 0;
  return {
    symbol,
    price,
    source: 'MOCK',
    timestamp: new Date().toISOString(),
    simulationOnly: true,
    warning
  };
}

async function fetchOnlineCandles(symbol: string, timeframe: string, limit: number) {
  return marketDataConfig.provider === 'COINGECKO_PUBLIC'
    ? fetchCoingeckoCandles(symbol, timeframe, limit)
    : fetchBinanceCandles(symbol, timeframe, limit);
}

async function fetchOnlinePrice(symbol: string) {
  return marketDataConfig.provider === 'COINGECKO_PUBLIC'
    ? fetchCoingeckoPrice(symbol)
    : fetchBinancePrice(symbol);
}

export function getMarketDataStatus(): MarketDataStatus {
  const cache = getCacheSummary();
  audit('ENGINE', 'Market data status read', 'Read-only market data status returned.', 'info');

  return {
    mode: marketDataConfig.mode,
    onlineEnabled: marketDataConfig.onlineEnabled,
    provider: marketDataConfig.provider,
    cacheStatus: cache.cacheStatus,
    simulationOnly: true,
    lastFetchedAt: cache.lastFetchedAt,
    fallbackReason: cache.entries.find((entry) => entry.fallbackReason)?.fallbackReason
  };
}

export function updateMarketDataMode(mode: MarketDataMode) {
  setMarketDataMode(mode);
  audit('ENGINE', 'Market data mode changed', `Market data mode changed to ${mode}. No trading mode exists.`, 'success');
  return getMarketDataStatus();
}

export function getMarketDataCacheSummary() {
  return getCacheSummary();
}

export async function getMarketPrice(symbolInput?: string): Promise<MarketDataFetchResult<MarketDataPrice>> {
  const symbol = normalizeSymbol(symbolInput);
  const timeframe = defaultTimeframe;
  const cached = getCachedEntry(symbol, timeframe);

  if (marketDataConfig.mode === 'MOCK_ONLY' || !marketDataConfig.onlineEnabled) {
    audit(symbol, 'Mock fallback used', 'Price returned from mock data because online market data is disabled.', 'warning');
    const data = mockMarketPrice(symbol, timeframe, 'Online market data is disabled; mock price returned.');
    return { data, warning: data.warning, usedCache: false, source: 'MOCK' };
  }

  if (marketDataConfig.mode === 'OFFLINE_CACHE') {
    if (cached?.price) {
      audit(symbol, 'Cache used', 'Price returned from offline cache.', 'info');
      return { data: cached.price, usedCache: true, source: cached.price.source };
    }
    const data = mockMarketPrice(symbol, timeframe, 'Offline cache is empty; mock price returned.');
    audit(symbol, 'Mock fallback used', data.warning ?? 'Mock price returned.', 'warning');
    return { data, warning: data.warning, usedCache: false, source: 'MOCK' };
  }

  if (isRefreshTooSoon(symbol, timeframe, marketDataConfig.minimumRefreshIntervalMs) && cached?.price) {
    audit(symbol, 'Cache used', 'Price request was inside the minimum refresh interval.', 'info');
    return { data: cached.price, usedCache: true, source: cached.price.source };
  }

  try {
    audit(symbol, 'Online data fetch started', 'Started read-only online price fetch.', 'info');
    const data = await fetchOnlinePrice(symbol);
    setCachedPrice(symbol, timeframe, data);
    audit(symbol, 'Online data fetch completed', 'Completed read-only online price fetch.', 'success');
    return { data, usedCache: false, source: data.source };
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'Online price fetch failed.';
    audit(symbol, 'Online data fetch failed', reason, 'error');
    if (cached?.price) {
      setCachedPrice(symbol, timeframe, cached.price, reason);
      audit(symbol, 'Cache used', 'Online price failed; cached price returned.', 'warning');
      return { data: { ...cached.price, warning: reason }, warning: reason, usedCache: true, source: cached.price.source };
    }
    const data = mockMarketPrice(symbol, timeframe, reason);
    audit(symbol, 'Mock fallback used', 'Online price failed and cache was empty; mock price returned.', 'warning');
    return { data, warning: reason, usedCache: false, source: 'MOCK' };
  }
}

export async function getMarketCandles(
  symbolInput?: string,
  timeframe = defaultTimeframe,
  limit = 100
): Promise<MarketDataFetchResult<MarketDataCandle[]>> {
  const symbol = normalizeSymbol(symbolInput);
  const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 500);
  const cached = getCachedEntry(symbol, timeframe);

  if (marketDataConfig.mode === 'MOCK_ONLY' || !marketDataConfig.onlineEnabled) {
    audit(symbol, 'Mock fallback used', 'Candles returned from mock data because online market data is disabled.', 'warning');
    return {
      data: mockMarketCandles(symbol, timeframe, safeLimit),
      warning: 'Online market data is disabled; mock candles returned.',
      usedCache: false,
      source: 'MOCK'
    };
  }

  if (marketDataConfig.mode === 'OFFLINE_CACHE') {
    if (cached?.candles.length) {
      audit(symbol, 'Cache used', 'Candles returned from offline cache.', 'info');
      return { data: cached.candles.slice(-safeLimit), usedCache: true, source: cached.provider };
    }
    audit(symbol, 'Mock fallback used', 'Offline cache is empty; mock candles returned.', 'warning');
    return {
      data: mockMarketCandles(symbol, timeframe, safeLimit),
      warning: 'Offline cache is empty; mock candles returned.',
      usedCache: false,
      source: 'MOCK'
    };
  }

  if (isRefreshTooSoon(symbol, timeframe, marketDataConfig.minimumRefreshIntervalMs) && cached?.candles.length) {
    audit(symbol, 'Cache used', 'Candle request was inside the minimum refresh interval.', 'info');
    return { data: cached.candles.slice(-safeLimit), usedCache: true, source: cached.provider };
  }

  try {
    audit(symbol, 'Online data fetch started', 'Started read-only online candle fetch.', 'info');
    const data = await fetchOnlineCandles(symbol, timeframe, safeLimit);
    setCachedCandles({ symbol, timeframe, provider: data[0]?.source ?? marketDataConfig.provider, candles: data });
    audit(symbol, 'Online data fetch completed', `Completed read-only online candle fetch with ${data.length} candles.`, 'success');
    return { data, usedCache: false, source: data[0]?.source ?? marketDataConfig.provider };
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'Online candle fetch failed.';
    audit(symbol, 'Online data fetch failed', reason, 'error');
    if (cached?.candles.length) {
      setCachedCandles({ symbol, timeframe, provider: cached.provider, candles: cached.candles, fallbackReason: reason });
      audit(symbol, 'Cache used', 'Online candle fetch failed; cached candles returned.', 'warning');
      return { data: cached.candles.slice(-safeLimit), warning: reason, usedCache: true, source: cached.provider };
    }
    audit(symbol, 'Mock fallback used', 'Online candle fetch failed and cache was empty; mock candles returned.', 'warning');
    return { data: mockMarketCandles(symbol, timeframe, safeLimit), warning: reason, usedCache: false, source: 'MOCK' };
  }
}

export async function syncMarketData(symbolInput?: string, timeframe = defaultTimeframe, limit = 100) {
  const symbol = normalizeSymbol(symbolInput);
  const candles = await getMarketCandles(symbol, timeframe, limit);
  const price = await getMarketPrice(symbol);

  return {
    symbol,
    timeframe,
    candles: candles.data.length,
    price: price.data.price,
    warnings: [candles.warning, price.warning].filter(Boolean),
    cache: getCacheSummary(),
    simulationOnly: true
  };
}

export async function resolveCandlesForEngine(input: {
  symbol?: string;
  timeframe?: string;
  marketDataSource?: EngineMarketDataSource;
}): Promise<{ candles: Candle[]; warning?: string; source: EngineMarketDataSource }> {
  const source = input.marketDataSource ?? 'MOCK';
  if (source === 'MOCK') {
    return { candles: mockCandles, source: 'MOCK' };
  }

  if (source === 'CACHE') {
    const cached = getCachedEntry(normalizeSymbol(input.symbol), input.timeframe ?? defaultTimeframe);
    if (cached?.candles.length) {
      audit(cached.symbol, 'Cache used', 'Engine used offline cached candles for simulation analysis/backtesting.', 'info');
      return { candles: cached.candles, source: 'CACHE' };
    }
    audit(normalizeSymbol(input.symbol), 'Mock fallback used', 'Requested cache for engine, but cache was empty.', 'warning');
    return { candles: mockCandles, warning: 'Offline cache was empty; mock candles were used.', source: 'MOCK' };
  }

  const result = await getMarketCandles(input.symbol, input.timeframe ?? defaultTimeframe, 100);
  if (result.source !== 'MOCK') {
    return {
      candles: result.data,
      warning: result.warning,
      source: result.usedCache ? 'CACHE' : 'ONLINE_READ_ONLY'
    };
  }

  return {
    candles: mockCandles,
    warning: result.warning ?? 'Online market data failed; cache was unavailable and mock candles were used.',
    source: 'MOCK'
  };
}

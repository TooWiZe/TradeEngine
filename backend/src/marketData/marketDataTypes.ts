export type MarketDataMode = 'MOCK_ONLY' | 'ONLINE_READ_ONLY' | 'OFFLINE_CACHE';

export type MarketDataProvider = 'MOCK' | 'BINANCE_PUBLIC' | 'COINGECKO_PUBLIC';

export type EngineMarketDataSource = 'MOCK' | 'ONLINE_READ_ONLY' | 'CACHE';

export type MarketDataCandle = {
  timestamp: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  source: MarketDataProvider;
  symbol: string;
  timeframe: string;
};

export type MarketDataPrice = {
  symbol: string;
  price: number;
  source: MarketDataProvider;
  timestamp: string;
  simulationOnly: true;
  warning?: string;
};

export type MarketDataCacheEntry = {
  symbol: string;
  timeframe: string;
  provider: MarketDataProvider;
  lastFetchedAt: string;
  candles: MarketDataCandle[];
  price?: MarketDataPrice;
  fallbackReason?: string;
};

export type MarketDataCacheSummary = {
  entries: Array<{
    symbol: string;
    timeframe: string;
    provider: MarketDataProvider;
    lastFetchedAt: string;
    candleCount: number;
    latestClose?: number;
    fallbackReason?: string;
  }>;
  entryCount: number;
  lastFetchedAt?: string;
  cacheStatus: 'EMPTY' | 'READY';
};

export type MarketDataStatus = {
  mode: MarketDataMode;
  onlineEnabled: boolean;
  provider: MarketDataProvider;
  cacheStatus: 'EMPTY' | 'READY';
  simulationOnly: true;
  lastFetchedAt?: string;
  fallbackReason?: string;
};

export type MarketDataFetchResult<T> = {
  data: T;
  warning?: string;
  usedCache: boolean;
  source: MarketDataProvider;
};

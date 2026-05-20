import type { MarketDataMode, MarketDataProvider } from './marketDataTypes.js';

function envFlag(name: string, fallback: boolean) {
  const value = process.env[name];
  if (value === undefined) return fallback;
  return value.toLowerCase() === 'true';
}

function envNumber(name: string, fallback: number) {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

const allowedModes: MarketDataMode[] = ['MOCK_ONLY', 'ONLINE_READ_ONLY', 'OFFLINE_CACHE'];

function parseMode(value?: string): MarketDataMode {
  return allowedModes.includes(value as MarketDataMode) ? (value as MarketDataMode) : 'MOCK_ONLY';
}

export const marketDataConfig = {
  mode: parseMode(process.env.MARKET_DATA_MODE),
  onlineEnabled: envFlag('ENABLE_ONLINE_MARKET_DATA', false),
  provider: 'BINANCE_PUBLIC' as MarketDataProvider,
  minimumRefreshIntervalMs: envNumber('MARKET_DATA_MIN_REFRESH_SECONDS', 60) * 1000
};

export function setMarketDataMode(mode: MarketDataMode) {
  if (!allowedModes.includes(mode)) {
    throw new Error('Invalid market data mode.');
  }

  marketDataConfig.mode = mode;
}

export function getAllowedMarketDataModes() {
  return [...allowedModes];
}

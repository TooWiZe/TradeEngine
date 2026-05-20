export type PublicLatestMarketData = {
  symbol: string;
  source: string;
  price: number;
  currency: string;
  lastUpdated: string | null;
  simulationOnly: true;
  readOnly: true;
  warning?: string;
  message?: string;
};

export type PublicCollectedCandle = {
  timestamp: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  source: string;
};

export type PublicCollectedCandles = {
  symbol: string;
  timeframe: string;
  source: string;
  candles: PublicCollectedCandle[];
  lastUpdated: string | null;
  simulationOnly: true;
  readOnly: true;
};

export type PublicCollectorStatus = {
  status: 'NOT_RUN_YET' | 'SUCCESS' | 'FAILED_WITH_FALLBACK';
  lastRun: string | null;
  provider: string | null;
  fallbackUsed: boolean;
  message?: string;
  simulationOnly: true;
  readOnly: true;
};

function publicDataUrl(fileName: string) {
  const baseUrl = import.meta.env.BASE_URL || '/';
  return `${baseUrl.replace(/\/$/, '')}/data/${fileName}`;
}

async function loadPublicJson<T>(fileName: string): Promise<T> {
  const response = await fetch(publicDataUrl(fileName), { cache: 'no-store' });

  if (!response.ok) {
    throw new Error(`Unable to load ${fileName}.`);
  }

  return response.json() as Promise<T>;
}

export function getLatestMarketData() {
  return loadPublicJson<PublicLatestMarketData>('latest-market.json');
}

export function getCollectedCandles() {
  return loadPublicJson<PublicCollectedCandles>('candles-btc-php.json');
}

export function getCollectorStatus() {
  return loadPublicJson<PublicCollectorStatus>('collector-status.json');
}

import { Router } from 'express';
import {
  getMarketCandles,
  getMarketDataCacheSummary,
  getMarketDataStatus,
  getMarketPrice,
  syncMarketData,
  updateMarketDataMode
} from '../marketData/marketDataService.js';
import type { MarketDataMode } from '../marketData/marketDataTypes.js';
import { HttpError } from '../utils/httpError.js';

export const marketDataRoutes = Router();

marketDataRoutes.get('/market-data/status', (_request, response) => {
  response.json({ success: true, data: getMarketDataStatus() });
});

marketDataRoutes.get('/market-data/price', async (request, response) => {
  try {
    const result = await getMarketPrice(String(request.query.symbol ?? 'BTC'));
    response.json({ success: true, data: result.data, warning: result.warning });
  } catch (error) {
    response.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Market price request failed.'
    });
  }
});

marketDataRoutes.get('/market-data/candles', async (request, response) => {
  try {
    const result = await getMarketCandles(
      String(request.query.symbol ?? 'BTC'),
      String(request.query.timeframe ?? '15m'),
      Number(request.query.limit ?? 100)
    );
    response.json({ success: true, data: result.data, warning: result.warning });
  } catch (error) {
    response.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Market candle request failed.'
    });
  }
});

marketDataRoutes.post('/market-data/sync', async (request, response) => {
  try {
    const result = await syncMarketData(request.body?.symbol, request.body?.timeframe, request.body?.limit);
    response.json({ success: true, data: result });
  } catch (error) {
    response.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Market data sync failed.'
    });
  }
});

marketDataRoutes.get('/market-data/cache', (_request, response) => {
  response.json({ success: true, data: getMarketDataCacheSummary() });
});

marketDataRoutes.post('/market-data/mode', (request, response) => {
  const mode = request.body?.mode as MarketDataMode | undefined;
  if (!mode || !['MOCK_ONLY', 'ONLINE_READ_ONLY', 'OFFLINE_CACHE'].includes(mode)) {
    throw new HttpError(400, 'mode must be MOCK_ONLY, ONLINE_READ_ONLY, or OFFLINE_CACHE.');
  }

  response.json({ success: true, data: updateMarketDataMode(mode) });
});

import { Router } from 'express';
import { engineConfig } from '../config/engineConfig.js';
import { addAuditLog, getAuditLogs } from '../audit/auditLogger.js';
import { runBacktest } from '../backtest/backtestEngine.js';
import { calculateIndicators } from '../services/indicatorService.js';
import { getHistoricalDataset } from '../services/historicalDataService.js';
import { generateSignal } from '../signal/signalEngine.js';
import { runPaperSimulation } from '../simulation/simulationEngine.js';
import { HttpError } from '../utils/httpError.js';
import { resolveCandlesForEngine } from '../marketData/marketDataService.js';
import type { EngineMarketDataSource } from '../marketData/marketDataTypes.js';

export const engineRoutes = Router();

engineRoutes.post('/engine/analyze', async (request, response, next) => {
  try {
    const { symbol = 'BTC/PHP', timeframe = '15m', marketDataSource = 'MOCK' } = request.body ?? {};
    const marketData = await resolveCandlesForEngine({
      symbol,
      timeframe,
      marketDataSource: marketDataSource as EngineMarketDataSource
    });
    const indicators = calculateIndicators(marketData.candles);
    const result = generateSignal(symbol, timeframe, indicators);

    engineConfig.currentSignal = result.signal;
    engineConfig.confidence = result.confidence;

    addAuditLog({
      type: 'analysis',
      symbol,
      event: 'Analysis request',
      details: `Returned ${result.signal} with ${result.confidence}% confidence using ${marketData.source} market data.`,
      status: result.signal === 'AVOID' ? 'warning' : 'success'
    });

    response.json({
      success: true,
      data: { ...result, marketDataSource: marketData.source, warning: marketData.warning }
    });
  } catch (error) {
    next(error);
  }
});

engineRoutes.post('/engine/simulate', (request, response) => {
  const { symbol, side, entryPrice, amount } = request.body ?? {};
  if (!symbol || !side || !entryPrice || !amount) {
    throw new HttpError(400, 'symbol, side, entryPrice, and amount are required.');
  }
  if (side !== 'BUY' && side !== 'SELL') {
    throw new HttpError(400, 'side must be BUY or SELL.');
  }

  addAuditLog({
    type: 'simulation',
    symbol,
    event: 'Simulation request',
    details: 'Paper simulation requested. No real order execution is available.',
    status: 'info'
  });

  const result = runPaperSimulation({
    symbol,
    side,
    entryPrice: Number(entryPrice),
    amount: Number(amount)
  });

  addAuditLog({
    type: 'simulation',
    symbol,
    event: 'Simulation request',
    details: `Paper simulation ${result.simulationId} completed with ${result.result}.`,
    status: 'success'
  });

  response.json({ success: true, data: result });
});

engineRoutes.post('/engine/backtest', async (request, response, next) => {
  try {
    const { symbol = 'BTC/PHP', timeframe = '15m', period = '30D', datasetId, marketDataSource = 'MOCK' } =
      request.body ?? {};
    const dataset = typeof datasetId === 'string' ? getHistoricalDataset(datasetId) : undefined;

    if (datasetId && !dataset) {
      throw new HttpError(404, 'Historical dataset not found.');
    }

    const marketData = dataset
      ? undefined
      : await resolveCandlesForEngine({
          symbol,
          timeframe,
          marketDataSource: marketDataSource as EngineMarketDataSource
        });

    const result = runBacktest({
      symbol: dataset?.symbol ?? symbol,
      timeframe: dataset?.timeframe ?? timeframe,
      period,
      datasetId: dataset?.datasetId,
      candles: dataset?.candles ?? marketData?.candles
    });

    addAuditLog({
      type: 'backtest',
      symbol: result.symbol,
      event: dataset
        ? 'Backtest using imported dataset'
        : marketData?.source === 'ONLINE_READ_ONLY'
          ? 'Backtest using online read-only candles'
          : marketData?.source === 'CACHE'
            ? 'Backtest using cached candles'
            : 'Backtest fallback to mock candles',
      details: dataset
        ? `Backtest using imported dataset ${dataset.datasetId} completed for ${result.timeframe}/${period}. Simulation/backtest only.`
        : `Backtest completed for ${timeframe}/${period} using ${marketData?.source ?? 'MOCK'} market data. Simulation/backtest only.`,
      status: marketData?.warning ? 'warning' : 'success'
    });

    response.json({
      success: true,
      data: { ...result, marketDataSource: marketData?.source ?? 'DATASET', warning: marketData?.warning }
    });
  } catch (error) {
    next(error);
  }
});

engineRoutes.get('/engine/config', (_request, response) => {
  addAuditLog({
    type: 'config',
    symbol: 'ENGINE',
    event: 'Config read',
    details: 'Simulation-only engine configuration returned.',
    status: 'info'
  });

  response.json({ success: true, data: engineConfig });
});

engineRoutes.put('/engine/config', (request, response) => {
  const blockedKeys = [
    'liveTradingEnabled',
    'withdrawalsEnabled',
    'exchangeConnectionEnabled'
  ] as const;

  for (const key of blockedKeys) {
    if (request.body?.[key] === true) {
      addAuditLog({
        type: 'config',
        symbol: 'ENGINE',
        event: 'Config update',
        details: `${key} cannot be enabled on a simulation-only backend.`,
        status: 'blocked'
      });
      throw new HttpError(400, `${key} cannot be enabled. This backend is SIMULATION_ONLY.`);
    }
  }

  const allowedKeys = [
    'minimumConfidence',
    'stopLossPercent',
    'takeProfitPercent',
    'maxTradeAmount',
    'dailyLossLimit',
    'cooldownMinutes',
    'killSwitchEnabled'
  ] as const;

  for (const key of allowedKeys) {
    if (request.body?.[key] !== undefined) {
      const value = request.body[key];
      if (key === 'killSwitchEnabled') engineConfig.killSwitchEnabled = Boolean(value);
      else engineConfig[key] = Number(value);
    }
  }

  addAuditLog({
    type: 'config',
    symbol: 'ENGINE',
    event: 'Config update',
    details: 'Simulation-only engine configuration updated.',
    status: 'success'
  });

  response.json({ success: true, data: engineConfig });
});

engineRoutes.get('/engine/audit', (_request, response) => {
  addAuditLog({
    type: 'audit',
    symbol: 'ENGINE',
    event: 'Audit log read',
    details: 'Audit logs returned. Logs are not suppressed.',
    status: 'info'
  });

  response.json({ success: true, data: getAuditLogs() });
});

engineRoutes.post('/engine/kill-switch', (_request, response) => {
  engineConfig.killSwitchEnabled = true;
  engineConfig.engineStatus = 'DISABLED';
  engineConfig.currentSignal = 'AVOID';
  engineConfig.confidence = 0;

  addAuditLog({
    type: 'risk',
    symbol: 'ENGINE',
    event: 'Kill switch activated',
    details: 'Engine decisions disabled. Simulation requests are blocked.',
    status: 'blocked'
  });

  response.json({ success: true, data: engineConfig });
});

engineRoutes.post('/engine/reset', (_request, response) => {
  engineConfig.killSwitchEnabled = false;
  engineConfig.engineStatus = 'RUNNING';
  engineConfig.currentSignal = 'WAIT';
  engineConfig.confidence = 50;

  addAuditLog({
    type: 'system',
    symbol: 'ENGINE',
    event: 'Engine reset',
    details: 'Simulation engine reset to RUNNING state.',
    status: 'success'
  });

  response.json({ success: true, data: engineConfig });
});

import { Router } from 'express';
import { addAuditLog } from '../audit/auditLogger.js';
import { getHistoricalDataset } from '../services/historicalDataService.js';
import { compareStrategies } from '../strategies/strategyComparisonEngine.js';
import {
  getStrategyDefinition,
  isStrategyVersion,
  listStrategies
} from '../strategies/strategyRegistry.js';
import { runStrategyBacktest } from '../strategies/strategyRunner.js';
import type { StrategyVersion } from '../types/engine.js';
import { HttpError } from '../utils/httpError.js';

export const strategyRoutes = Router();

function resolveDataset(datasetId: unknown) {
  if (typeof datasetId !== 'string' || !datasetId.trim()) return undefined;

  const dataset = getHistoricalDataset(datasetId);
  if (!dataset) {
    throw new HttpError(404, 'Historical dataset not found.');
  }

  return dataset;
}

function parseStrategyIds(input: unknown): StrategyVersion[] {
  if (!Array.isArray(input) || input.length === 0) {
    throw new HttpError(400, 'strategyIds must be a non-empty array.');
  }

  return input.map((strategyId) => {
    if (typeof strategyId !== 'string' || !isStrategyVersion(strategyId)) {
      throw new HttpError(400, `Unknown strategyId: ${String(strategyId)}.`);
    }

    return strategyId;
  });
}

strategyRoutes.get('/strategies', (_request, response) => {
  const strategies = listStrategies();

  addAuditLog({
    type: 'strategy',
    symbol: 'ENGINE',
    event: 'Strategy list read',
    details: `Returned ${strategies.length} simulation strategy versions.`,
    status: 'info'
  });

  response.json({ success: true, data: strategies });
});

strategyRoutes.get('/strategies/:strategyId', (request, response) => {
  const strategy = getStrategyDefinition(request.params.strategyId);
  if (!strategy) {
    throw new HttpError(404, 'Strategy not found.');
  }

  addAuditLog({
    type: 'strategy',
    symbol: 'ENGINE',
    event: 'Strategy details read',
    details: `Returned details for ${strategy.strategyName}.`,
    status: 'info'
  });

  response.json({ success: true, data: strategy });
});

strategyRoutes.post('/strategies/backtest', (request, response) => {
  const {
    strategyId,
    symbol = 'BTC/PHP',
    timeframe = '15m',
    period = '30D',
    datasetId
  } = request.body ?? {};

  if (typeof strategyId !== 'string' || !isStrategyVersion(strategyId)) {
    throw new HttpError(400, 'A valid strategyId is required.');
  }

  const dataset = resolveDataset(datasetId);

  addAuditLog({
    type: 'strategy',
    symbol: dataset?.symbol ?? symbol,
    event: 'Strategy backtest started',
    details: `Started ${strategyId} backtest with ${dataset ? `dataset ${dataset.datasetId}` : 'mock candles'}.`,
    status: 'info'
  });

  const result = runStrategyBacktest({
    strategyId,
    symbol: dataset?.symbol ?? symbol,
    timeframe: dataset?.timeframe ?? timeframe,
    period,
    datasetId: dataset?.datasetId,
    candles: dataset?.candles
  });

  addAuditLog({
    type: 'strategy',
    symbol: result.symbol,
    event: 'Strategy backtest completed',
    details: `${result.strategyName} completed with ${result.totalSignals} simulated signals. No real trading occurred.`,
    status: 'success'
  });

  response.json({ success: true, data: result });
});

strategyRoutes.post('/strategies/compare', (request, response) => {
  const {
    strategyIds,
    symbol = 'BTC/PHP',
    timeframe = '15m',
    period = '30D',
    datasetId
  } = request.body ?? {};

  try {
    const parsedStrategyIds = parseStrategyIds(strategyIds);
    const dataset = resolveDataset(datasetId);

    addAuditLog({
      type: 'strategy',
      symbol: dataset?.symbol ?? symbol,
      event: 'Strategy comparison started',
      details: `Started comparison for ${parsedStrategyIds.join(', ')} with ${dataset ? `dataset ${dataset.datasetId}` : 'mock candles'}.`,
      status: 'info'
    });

    const result = compareStrategies({
      strategyIds: parsedStrategyIds,
      symbol: dataset?.symbol ?? symbol,
      timeframe: dataset?.timeframe ?? timeframe,
      period,
      datasetId: dataset?.datasetId,
      candles: dataset?.candles
    });

    addAuditLog({
      type: 'strategy',
      symbol: dataset?.symbol ?? symbol,
      event: 'Strategy comparison completed',
      details: `Compared ${result.results.length} simulation strategies. Best: ${result.bestStrategy?.strategyName ?? 'none'}.`,
      status: 'success'
    });

    response.json({ success: true, data: result });
  } catch (error) {
    addAuditLog({
      type: 'strategy',
      symbol: typeof symbol === 'string' ? symbol : 'ENGINE',
      event: 'Strategy comparison failed',
      details: error instanceof Error ? error.message : 'Strategy comparison failed.',
      status: 'error'
    });

    throw error;
  }
});

strategyRoutes.post('/strategies/compare-all', (request, response) => {
  const strategyIds = listStrategies().map((strategy) => strategy.strategyId);
  const { symbol = 'BTC/PHP', timeframe = '15m', period = '30D', datasetId } = request.body ?? {};

  try {
    const dataset = resolveDataset(datasetId);

    addAuditLog({
      type: 'strategy',
      symbol: dataset?.symbol ?? symbol,
      event: 'Strategy comparison started',
      details: `Started comparison for all registered strategies with ${dataset ? `dataset ${dataset.datasetId}` : 'mock candles'}.`,
      status: 'info'
    });

    const result = compareStrategies({
      strategyIds,
      symbol: dataset?.symbol ?? symbol,
      timeframe: dataset?.timeframe ?? timeframe,
      period,
      datasetId: dataset?.datasetId,
      candles: dataset?.candles
    });

    addAuditLog({
      type: 'strategy',
      symbol: dataset?.symbol ?? symbol,
      event: 'Strategy comparison completed',
      details: `Compared all ${result.results.length} simulation strategies. Best: ${result.bestStrategy?.strategyName ?? 'none'}.`,
      status: 'success'
    });

    response.json({ success: true, data: result });
  } catch (error) {
    addAuditLog({
      type: 'strategy',
      symbol: typeof symbol === 'string' ? symbol : 'ENGINE',
      event: 'Strategy comparison failed',
      details: error instanceof Error ? error.message : 'Strategy comparison failed.',
      status: 'error'
    });

    throw error;
  }
});

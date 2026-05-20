import { getHistoricalDataset } from '../services/historicalDataService.js';
import { compareStrategies } from '../strategies/strategyComparisonEngine.js';
import { isStrategyVersion, listStrategies } from '../strategies/strategyRegistry.js';
import type {
  EvaluationRunRequest,
  EvaluationRunResult,
  EvaluationSummary,
  StrategyMetricSummary,
  StrategyVersion
} from '../types/engine.js';
import { HttpError } from '../utils/httpError.js';

export const EVALUATION_WARNING =
  'This evaluation is for simulation and backtesting only. It does not provide financial advice, does not place trades, does not connect to an exchange, and does not manage real funds.';

function createEvaluationId() {
  return `EVAL-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function parseStrategyIds(strategyIds: unknown): StrategyVersion[] {
  if (strategyIds === undefined || strategyIds === null) {
    return listStrategies().map((strategy) => strategy.strategyId);
  }

  if (!Array.isArray(strategyIds) || strategyIds.length === 0) {
    throw new HttpError(400, 'strategyIds must be a non-empty array when provided.');
  }

  return strategyIds.map((strategyId) => {
    if (typeof strategyId !== 'string' || !isStrategyVersion(strategyId)) {
      throw new HttpError(400, `Unknown strategyId: ${String(strategyId)}.`);
    }

    return strategyId;
  });
}

function buildSummary(ranking: StrategyMetricSummary[]): EvaluationSummary {
  const totalSignals = ranking.reduce((sum, result) => sum + result.totalSignals, 0);
  const lowestDrawdownMetric = [...ranking].sort(
    (left, right) => Math.abs(left.maxDrawdown) - Math.abs(right.maxDrawdown)
  )[0];
  const bestMetric = ranking[0];

  return {
    totalStrategies: ranking.length,
    totalSignals,
    bestWinRate: Math.max(...ranking.map((result) => result.winRate), 0),
    bestProfitFactor: Math.max(...ranking.map((result) => result.profitFactor), 0),
    lowestDrawdown: lowestDrawdownMetric?.maxDrawdown ?? 0,
    highestScore: bestMetric?.score ?? 0,
    recommendedForFurtherTesting: bestMetric?.strategyId ?? 'none',
    warning: EVALUATION_WARNING
  };
}

export function runEvaluation(request: EvaluationRunRequest): EvaluationRunResult {
  const symbol = request.symbol?.trim() || 'BTC/PHP';
  const timeframe = request.timeframe?.trim() || '15m';
  const period = request.period?.trim() || '30D';
  const strategyIds = parseStrategyIds(request.strategyIds);
  const startedAt = new Date().toISOString();

  const dataset =
    typeof request.datasetId === 'string' && request.datasetId.trim()
      ? getHistoricalDataset(request.datasetId.trim())
      : undefined;

  if (request.datasetId && !dataset) {
    throw new HttpError(404, 'Historical dataset not found.');
  }

  const comparison = compareStrategies({
    strategyIds,
    symbol: dataset?.symbol ?? symbol,
    timeframe: dataset?.timeframe ?? timeframe,
    period,
    datasetId: dataset?.datasetId,
    candles: dataset?.candles
  });

  const completedAt = new Date().toISOString();

  return {
    evaluationId: createEvaluationId(),
    symbol: dataset?.symbol ?? symbol,
    timeframe: dataset?.timeframe ?? timeframe,
    period,
    datasetId: dataset?.datasetId,
    strategyIds,
    startedAt,
    completedAt,
    bestStrategy: comparison.bestStrategy?.strategyId ?? 'none',
    worstStrategy: comparison.worstStrategy?.strategyId ?? 'none',
    results: [comparison],
    summary: buildSummary(comparison.ranking),
    simulationOnly: true
  };
}

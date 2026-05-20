import type {
  Candle,
  StrategyComparisonResult,
  StrategyMetricSummary,
  StrategyVersion
} from '../types/engine.js';
import { runStrategyBacktest } from './strategyRunner.js';

type ComparisonInput = {
  strategyIds: StrategyVersion[];
  symbol: string;
  timeframe: string;
  period: string;
  datasetId?: string;
  candles?: Candle[];
};

function clamp(value: number) {
  return Math.max(0, Math.min(100, value));
}

function scoreResult(input: {
  winRate: number;
  profitFactor: number;
  maxDrawdown: number;
  totalSignals: number;
  totalCandles: number;
}) {
  const winRateScore = clamp(input.winRate);
  const profitFactorScore = clamp((Math.min(input.profitFactor, 3) / 3) * 100);
  const drawdownScore = clamp(100 - Math.min(Math.abs(input.maxDrawdown), 25) * 4);
  const consistencyScore = clamp((input.totalSignals / Math.max(input.totalCandles - 30, 1)) * 100);

  return Number(
    (
      winRateScore * 0.3 +
      profitFactorScore * 0.25 +
      drawdownScore * 0.25 +
      consistencyScore * 0.2
    ).toFixed(1)
  );
}

export function compareStrategies(input: ComparisonInput): StrategyComparisonResult {
  const rawResults = input.strategyIds.map((strategyId) => {
    const backtest = runStrategyBacktest({
      strategyId,
      symbol: input.symbol,
      timeframe: input.timeframe,
      period: input.period,
      datasetId: input.datasetId,
      candles: input.candles
    });

    return {
      strategyId: backtest.strategyId,
      strategyName: backtest.strategyName,
      version: backtest.version,
      datasetId: backtest.datasetId,
      symbol: backtest.symbol,
      timeframe: backtest.timeframe,
      totalCandles: backtest.totalCandles,
      totalSignals: backtest.totalSignals,
      winRate: backtest.winRate,
      lossRate: backtest.lossRate,
      netProfitLoss: backtest.netProfitLoss,
      profitFactor: backtest.profitFactor,
      maxDrawdown: backtest.maxDrawdown,
      averageWin: backtest.averageWin,
      averageLoss: backtest.averageLoss,
      score: scoreResult(backtest),
      ranking: 0,
      timestamp: backtest.timestamp
    };
  });

  const ranking = [...rawResults]
    .sort((left, right) => right.score - left.score)
    .map((result, index) => ({
      ...result,
      ranking: index + 1
    }));

  const rankingByStrategy = new Map(ranking.map((result) => [result.strategyId, result.ranking]));
  const results: StrategyMetricSummary[] = rawResults.map((result) => ({
    ...result,
    ranking: rankingByStrategy.get(result.strategyId) ?? 0
  }));

  return {
    results,
    ranking,
    bestStrategy: ranking[0],
    worstStrategy: ranking[ranking.length - 1],
    notes: [
      'Strategy comparison is simulation/backtesting only.',
      'Score combines win rate, profit factor, max drawdown, and signal consistency.',
      'No endpoint executes real trades or connects to live exchanges.'
    ],
    timestamp: new Date().toISOString()
  };
}

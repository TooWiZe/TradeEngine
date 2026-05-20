import { engineConfig } from '../config/engineConfig.js';
import { mockCandles } from '../data/mockCandles.js';
import { calculateIndicators } from '../services/indicatorService.js';
import type {
  Candle,
  StrategyBacktestResult,
  StrategyRunResult,
  StrategyVersion
} from '../types/engine.js';
import { runV1BaselineStrategy } from './versions/v1BaselineStrategy.js';
import { runV11ConfidenceStrategy } from './versions/v11ConfidenceStrategy.js';
import { runV12RiskFilteredStrategy } from './versions/v12RiskFilteredStrategy.js';
import { runV13StopLossTakeProfitStrategy } from './versions/v13StopLossTakeProfitStrategy.js';

type StrategyRunInput = {
  strategyId: StrategyVersion;
  symbol: string;
  timeframe: string;
  candles: Candle[];
  index?: number;
};

type StrategyBacktestInput = {
  strategyId: StrategyVersion;
  symbol: string;
  timeframe: string;
  period: string;
  datasetId?: string;
  candles?: Candle[];
};

function calculateMaxDrawdown(equityCurve: number[]) {
  let peak = equityCurve[0] ?? 0;
  let maxDrawdown = 0;

  for (const equity of equityCurve) {
    peak = Math.max(peak, equity);
    maxDrawdown = Math.min(maxDrawdown, equity - peak);
  }

  return Number(maxDrawdown.toFixed(2));
}

function resolveStrategy(input: StrategyRunInput): StrategyRunResult {
  const index = input.index ?? input.candles.length - 1;
  const window = input.candles.slice(Math.max(0, index - 59), index + 1);
  const indicators = calculateIndicators(window);
  const currentCandle = input.candles[index];
  const nextCandle = input.candles[index + 1];

  if (input.strategyId === 'v1.0') {
    return runV1BaselineStrategy({
      symbol: input.symbol,
      timeframe: input.timeframe,
      indicators
    });
  }

  if (input.strategyId === 'v1.1') {
    return runV11ConfidenceStrategy({ indicators });
  }

  if (input.strategyId === 'v1.2') {
    return runV12RiskFilteredStrategy({ indicators });
  }

  return runV13StopLossTakeProfitStrategy({
    indicators,
    currentCandle,
    nextCandle
  });
}

function calculateOutcome(input: {
  strategy: StrategyRunResult;
  current: Candle;
  next: Candle;
}) {
  if (input.strategy.signal !== 'BUY' && input.strategy.signal !== 'SELL') {
    return undefined;
  }

  const side = input.strategy.signal;

  if (input.strategy.strategyId === 'v1.3' && side === 'BUY') {
    const stopLoss = input.current.close * (1 - engineConfig.stopLossPercent / 100);
    const takeProfit = input.current.close * (1 + engineConfig.takeProfitPercent / 100);

    if (input.next.low <= stopLoss) {
      return Number((((stopLoss - input.current.close) / input.current.close) * 100).toFixed(4));
    }

    if (input.next.high >= takeProfit) {
      return Number((((takeProfit - input.current.close) / input.current.close) * 100).toFixed(4));
    }
  }

  const change =
    side === 'BUY'
      ? ((input.next.close - input.current.close) / input.current.close) * 100
      : ((input.current.close - input.next.close) / input.current.close) * 100;

  return Number(change.toFixed(4));
}

export function runStrategy(input: StrategyRunInput): StrategyRunResult {
  return resolveStrategy(input);
}

export function runStrategyBacktest(input: StrategyBacktestInput): StrategyBacktestResult {
  const candles = input.candles && input.candles.length > 0 ? input.candles : mockCandles;
  const outcomes: number[] = [];
  const equityCurve: number[] = [0];
  let lastStrategyResult: StrategyRunResult | undefined;

  // Strategy backtests are simulation-only and never place live orders.
  for (let index = 29; index < candles.length - 1; index += 1) {
    const strategy = resolveStrategy({
      strategyId: input.strategyId,
      symbol: input.symbol,
      timeframe: input.timeframe,
      candles,
      index
    });
    lastStrategyResult = strategy;

    const outcome = calculateOutcome({
      strategy,
      current: candles[index],
      next: candles[index + 1]
    });

    if (outcome !== undefined) {
      outcomes.push(outcome);
      equityCurve.push(Number((equityCurve[equityCurve.length - 1] + outcome).toFixed(4)));
    }
  }

  if (!lastStrategyResult) {
    lastStrategyResult = resolveStrategy({
      strategyId: input.strategyId,
      symbol: input.symbol,
      timeframe: input.timeframe,
      candles,
      index: Math.max(0, candles.length - 1)
    });
  }

  const wins = outcomes.filter((change) => change > 0);
  const losses = outcomes.filter((change) => change <= 0);
  const totalSignals = outcomes.length;
  const winRate = totalSignals > 0 ? Number(((wins.length / totalSignals) * 100).toFixed(1)) : 0;
  const lossRate = totalSignals > 0 ? Number((100 - winRate).toFixed(1)) : 0;
  const netProfitLoss = Number(outcomes.reduce((sum, change) => sum + change, 0).toFixed(2));
  const averageWin = Number((wins.reduce((sum, change) => sum + change, 0) / Math.max(wins.length, 1)).toFixed(2));
  const averageLoss = Number((losses.reduce((sum, change) => sum + change, 0) / Math.max(losses.length, 1)).toFixed(2));
  const grossWin = wins.reduce((sum, change) => sum + change, 0);
  const grossLoss = Math.abs(losses.reduce((sum, change) => sum + change, 0));

  return {
    strategyId: lastStrategyResult.strategyId,
    strategyName: lastStrategyResult.strategyName,
    version: lastStrategyResult.version,
    datasetId: input.datasetId,
    symbol: input.symbol,
    timeframe: input.timeframe,
    period: input.period,
    totalCandles: candles.length,
    totalSignals,
    winRate,
    lossRate,
    netProfitLoss,
    profitFactor: totalSignals > 0 ? Number((grossWin / Math.max(grossLoss, 0.01)).toFixed(2)) : 0,
    maxDrawdown: calculateMaxDrawdown(equityCurve),
    averageWin,
    averageLoss,
    timestamp: new Date().toISOString(),
    simulationOnly: true,
    label: 'SIMULATION/BACKTEST ONLY'
  };
}

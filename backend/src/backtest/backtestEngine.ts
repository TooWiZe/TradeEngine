import { mockCandles } from '../data/mockCandles.js';
import { calculateIndicators } from '../services/indicatorService.js';
import { generateSignal } from '../signal/signalEngine.js';
import type { BacktestResult, Candle } from '../types/engine.js';

type BacktestInput = {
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

export function runBacktest(input: BacktestInput): BacktestResult {
  const candles = input.candles && input.candles.length > 0 ? input.candles : mockCandles;
  const outcomes: number[] = [];
  const equityCurve: number[] = [0];

  // Historical data import is for simulation/backtesting only.
  for (let index = 29; index < candles.length - 1; index += 1) {
    const window = candles.slice(Math.max(0, index - 59), index + 1);
    const indicators = calculateIndicators(window);
    const decision = generateSignal(input.symbol, input.timeframe, indicators);
    const current = candles[index];
    const next = candles[index + 1];
    const side = decision.signal === 'SELL' ? 'SELL' : indicators.emaTrend === 'bullish' ? 'BUY' : 'SELL';
    const change =
      side === 'BUY'
        ? ((next.close - current.close) / current.close) * 100
        : ((current.close - next.close) / current.close) * 100;

    const roundedChange = Number(change.toFixed(4));
    outcomes.push(roundedChange);
    equityCurve.push(Number((equityCurve[equityCurve.length - 1] + roundedChange).toFixed(4)));
  }

  if (outcomes.length === 0) {
    outcomes.push(
      ...candles.slice(1).map((candle, index) => {
        const previous = candles[index];
        return Number((((candle.close - previous.close) / previous.close) * 100).toFixed(4));
      })
    );
    outcomes.forEach((change) => {
      equityCurve.push(Number((equityCurve[equityCurve.length - 1] + change).toFixed(4)));
    });
  }

  const wins = outcomes.filter((change) => change > 0);
  const losses = outcomes.filter((change) => change <= 0);
  const totalSignals = outcomes.length;
  const winRate = Number(((wins.length / totalSignals) * 100).toFixed(1));
  const lossRate = Number((100 - winRate).toFixed(1));
  const netProfitLoss = Number(outcomes.reduce((sum, change) => sum + change, 0).toFixed(2));
  const averageWin = Number((wins.reduce((sum, change) => sum + change, 0) / Math.max(wins.length, 1)).toFixed(2));
  const averageLoss = Number((losses.reduce((sum, change) => sum + change, 0) / Math.max(losses.length, 1)).toFixed(2));
  const grossWin = wins.reduce((sum, change) => sum + change, 0);
  const grossLoss = Math.abs(losses.reduce((sum, change) => sum + change, 0));

  return {
    datasetId: input.datasetId,
    symbol: input.symbol,
    timeframe: input.timeframe,
    period: input.period,
    totalCandles: candles.length,
    totalSignals,
    winRate,
    lossRate,
    netProfitLoss,
    profitFactor: Number((grossWin / Math.max(grossLoss, 0.01)).toFixed(2)),
    maxDrawdown: calculateMaxDrawdown(equityCurve),
    averageWin,
    averageLoss,
    timestamp: new Date().toISOString(),
    simulationOnly: true,
    label: 'SIMULATION/BACKTEST ONLY'
  };
}

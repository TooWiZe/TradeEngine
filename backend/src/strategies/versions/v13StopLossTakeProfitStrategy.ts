import { engineConfig } from '../../config/engineConfig.js';
import { runV12RiskFilteredStrategy } from './v12RiskFilteredStrategy.js';
import type { Candle, IndicatorResult, StrategyRunResult } from '../../types/engine.js';

export function runV13StopLossTakeProfitStrategy(input: {
  indicators: IndicatorResult;
  currentCandle?: Candle;
  nextCandle?: Candle;
}): StrategyRunResult {
  const base = runV12RiskFilteredStrategy(input);
  const reasoningSummary = [
    ...base.reasoningSummary,
    `Stop-loss simulation set to ${engineConfig.stopLossPercent}%.`,
    `Take-profit simulation set to ${engineConfig.takeProfitPercent}%.`
  ];

  let exitReason: StrategyRunResult['exitReason'] = 'END_OF_PERIOD_CLOSE';
  if (base.signal === 'BUY' && input.currentCandle && input.nextCandle) {
    const stopLoss = input.currentCandle.close * (1 - engineConfig.stopLossPercent / 100);
    const takeProfit = input.currentCandle.close * (1 + engineConfig.takeProfitPercent / 100);

    if (input.nextCandle.low <= stopLoss) {
      exitReason = 'STOP_LOSS';
    } else if (input.nextCandle.high >= takeProfit) {
      exitReason = 'TAKE_PROFIT';
    }
  }

  return {
    ...base,
    strategyId: 'v1.3',
    strategyName: 'V1.3 Stop-Loss / Take-Profit',
    version: '1.3',
    reasoningSummary,
    invalidatingCondition: 'Signal is invalid if the simulated stop-loss is reached before take-profit.',
    exitReason
  };
}

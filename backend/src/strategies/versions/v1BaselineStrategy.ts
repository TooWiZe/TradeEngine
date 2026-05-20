import { generateSignal } from '../../signal/signalEngine.js';
import type { IndicatorResult, StrategyRunResult } from '../../types/engine.js';

export function runV1BaselineStrategy(input: {
  symbol: string;
  timeframe: string;
  indicators: IndicatorResult;
}): StrategyRunResult {
  const signal = generateSignal(input.symbol, input.timeframe, input.indicators);

  return {
    strategyId: 'v1.0',
    strategyName: 'V1.0 Baseline',
    version: '1.0',
    signal: signal.signal,
    confidence: signal.confidence,
    riskLevel: signal.riskLevel,
    reasoningSummary: signal.reasoningSummary,
    invalidatingCondition: signal.invalidatingCondition
  };
}

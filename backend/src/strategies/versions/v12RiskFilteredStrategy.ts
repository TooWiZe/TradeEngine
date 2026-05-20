import { runV11ConfidenceStrategy } from './v11ConfidenceStrategy.js';
import type { IndicatorResult, StrategyRunResult } from '../../types/engine.js';

export function runV12RiskFilteredStrategy(input: {
  indicators: IndicatorResult;
}): StrategyRunResult {
  const base = runV11ConfidenceStrategy(input);
  const reasoningSummary = [...base.reasoningSummary];

  if (input.indicators.volatilityLevel === 'high') {
    reasoningSummary.unshift('High volatility condition blocked the signal.');
    return {
      ...base,
      strategyId: 'v1.2',
      strategyName: 'V1.2 Risk Filtered',
      version: '1.2',
      signal: 'AVOID',
      confidence: 0,
      riskLevel: 'High',
      reasoningSummary,
      invalidatingCondition: 'Strategy blocks signals while volatility remains above the risk filter.'
    };
  }

  if (base.confidence < 68 || base.signal === 'SELL') {
    reasoningSummary.unshift('Risk filter blocked weak or defensive signal alignment.');
    return {
      ...base,
      strategyId: 'v1.2',
      strategyName: 'V1.2 Risk Filtered',
      version: '1.2',
      signal: 'WAIT',
      confidence: Math.min(base.confidence, 64),
      riskLevel: 'High',
      reasoningSummary,
      invalidatingCondition: 'Strategy requires stronger confidence before producing an actionable signal.'
    };
  }

  return {
    ...base,
    strategyId: 'v1.2',
    strategyName: 'V1.2 Risk Filtered',
    version: '1.2',
    riskLevel: base.confidence >= 78 ? 'Low' : 'Medium',
    invalidatingCondition: 'Signal is invalid if confidence drops below the risk-filtered threshold.'
  };
}

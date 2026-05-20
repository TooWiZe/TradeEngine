import { getRiskLevel } from '../../signal/signalEngine.js';
import type { IndicatorResult, SignalType, StrategyRunResult } from '../../types/engine.js';

function scoreIndicators(indicators: IndicatorResult) {
  let score = 45;
  const reasons: string[] = [];

  if (indicators.emaTrend === 'bullish') {
    score += 14;
    reasons.push('EMA trend is aligned upward.');
  } else {
    score -= 8;
    reasons.push('EMA trend is not aligned upward.');
  }

  if (indicators.macd.bullish) {
    score += 14;
    reasons.push('MACD momentum is positive.');
  } else {
    score -= 8;
    reasons.push('MACD momentum is not positive.');
  }

  if (indicators.rsi >= 45 && indicators.rsi <= 68) {
    score += 12;
    reasons.push('RSI is inside the preferred momentum band.');
  } else if (indicators.rsi > 75) {
    score -= 14;
    reasons.push('RSI is elevated.');
  } else {
    score -= 4;
    reasons.push('RSI alignment is weak.');
  }

  if (indicators.volumeCondition === 'above_average') {
    score += 10;
    reasons.push('Volume is above average.');
  } else {
    score -= 6;
    reasons.push('Volume is below average.');
  }

  if (indicators.resistance > indicators.support) {
    score += 5;
    reasons.push('Support/resistance range is available for validation.');
  }

  return { score: Math.max(0, Math.min(92, score)), reasons };
}

function signalFromScore(score: number, indicators: IndicatorResult): SignalType {
  if (indicators.volatilityLevel === 'high') return 'AVOID';
  if (score >= 72) return 'BUY';
  if (indicators.rsi > 75 || score <= 38) return 'SELL';
  return 'WAIT';
}

export function runV11ConfidenceStrategy(input: {
  indicators: IndicatorResult;
}): StrategyRunResult {
  const { score, reasons } = scoreIndicators(input.indicators);
  const signal = signalFromScore(score, input.indicators);
  const confidence = signal === 'AVOID' ? 0 : Math.round(score);

  return {
    strategyId: 'v1.1',
    strategyName: 'V1.1 Confidence Weighted',
    version: '1.1',
    signal,
    confidence,
    riskLevel: signal === 'AVOID' ? 'High' : getRiskLevel(confidence),
    reasoningSummary:
      signal === 'AVOID'
        ? ['Volatility is above the mock safety threshold.', ...reasons]
        : reasons,
    invalidatingCondition: 'Signal is invalid if indicator alignment falls below the weighted threshold.'
  };
}

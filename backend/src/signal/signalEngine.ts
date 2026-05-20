import { engineConfig } from '../config/engineConfig.js';
import type { IndicatorResult, SignalResult, SignalType } from '../types/engine.js';

function confidenceFor(signal: SignalType, indicators: IndicatorResult) {
  if (signal === 'AVOID') return 0;

  let confidence = 50;
  if (indicators.emaTrend === 'bullish') confidence += 10;
  if (indicators.macd.bullish) confidence += 10;
  if (indicators.rsi < 70) confidence += 8;
  if (indicators.volumeCondition === 'above_average') confidence += 7;
  if (signal === 'SELL') confidence -= 5;
  if (signal === 'WAIT') confidence -= 12;
  return Math.max(40, Math.min(90, confidence));
}

export function getRiskLevel(confidence: number) {
  if (confidence >= 75) return 'Low';
  if (confidence >= 60) return 'Medium';
  return 'High';
}

export function generateSignal(symbol: string, timeframe: string, indicators: IndicatorResult): SignalResult {
  if (engineConfig.killSwitchEnabled) {
    return {
      symbol,
      timeframe,
      signal: 'AVOID',
      confidence: 0,
      riskLevel: 'High',
      indicators,
      reasoningSummary: ['Kill switch is active. Engine decisions are disabled.'],
      invalidatingCondition: 'Reset the simulation engine before requesting new decisions.',
      timestamp: new Date().toISOString(),
      engineMode: engineConfig.engineMode
    };
  }

  let signal: SignalType = 'WAIT';
  const reasoningSummary: string[] = [];

  if (indicators.volatilityLevel === 'high') {
    signal = 'AVOID';
    reasoningSummary.push('Volatility is above the mock safety threshold.');
  } else if (
    indicators.emaTrend === 'bullish' &&
    indicators.macd.bullish &&
    indicators.rsi < 70 &&
    indicators.volumeCondition === 'above_average'
  ) {
    signal = 'BUY';
    reasoningSummary.push('EMA trend is bullish.');
    reasoningSummary.push('MACD shows bullish momentum.');
    reasoningSummary.push('RSI remains below the overbought threshold.');
    reasoningSummary.push('Volume is above average.');
  } else if (indicators.emaTrend === 'bearish' || indicators.rsi > 75) {
    signal = indicators.rsi > 75 ? 'SELL' : 'WAIT';
    reasoningSummary.push('EMA trend is bearish or RSI is elevated.');
  } else {
    signal = 'WAIT';
    reasoningSummary.push('Indicator alignment is unclear.');
  }

  const confidence = confidenceFor(signal, indicators);

  return {
    symbol,
    timeframe,
    signal,
    confidence,
    riskLevel: getRiskLevel(confidence),
    indicators,
    reasoningSummary,
    invalidatingCondition: 'Signal is invalid if price closes beyond support or resistance guardrails.',
    timestamp: new Date().toISOString(),
    engineMode: engineConfig.engineMode
  };
}

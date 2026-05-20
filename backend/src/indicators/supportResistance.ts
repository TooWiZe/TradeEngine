import type { Candle } from '../types/engine.js';

export function calculateSupportResistance(candles: Candle[], lookback = 20) {
  const slice = candles.slice(-lookback);
  return {
    support: Math.min(...slice.map((candle) => candle.low)),
    resistance: Math.max(...slice.map((candle) => candle.high))
  };
}

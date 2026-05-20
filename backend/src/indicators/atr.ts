import type { Candle } from '../types/engine.js';

export function calculateAtr(candles: Candle[], period = 14) {
  const slice = candles.slice(-(period + 1));
  const trueRanges: number[] = [];

  for (let index = 1; index < slice.length; index += 1) {
    const candle = slice[index];
    const previousClose = slice[index - 1].close;
    trueRanges.push(
      Math.max(
        candle.high - candle.low,
        Math.abs(candle.high - previousClose),
        Math.abs(candle.low - previousClose)
      )
    );
  }

  return trueRanges.reduce((sum, value) => sum + value, 0) / trueRanges.length;
}

import { calculateEma } from './ema.js';

export function calculateMacd(values: number[]) {
  const macdLine = calculateEma(values, 12) - calculateEma(values, 26);
  const recentMacd = values.slice(-9).map((_, index) => {
    const subset = values.slice(0, values.length - 8 + index);
    return calculateEma(subset, 12) - calculateEma(subset, 26);
  });
  const signalLine = calculateEma(recentMacd, Math.min(9, recentMacd.length));
  const histogram = macdLine - signalLine;

  return {
    macd: Number(macdLine.toFixed(2)),
    signal: Number(signalLine.toFixed(2)),
    histogram: Number(histogram.toFixed(2)),
    bullish: histogram > 0
  };
}

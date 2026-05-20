export function calculateEma(values: number[], period: number) {
  const multiplier = 2 / (period + 1);
  const seed = values.slice(0, period).reduce((sum, value) => sum + value, 0) / period;

  return values.slice(period).reduce((ema, value) => value * multiplier + ema * (1 - multiplier), seed);
}

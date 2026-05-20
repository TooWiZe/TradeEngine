import type { Candle } from '../types/engine.js';
import { assertNoCredentialData, validateCandles } from './candleValidator.js';

export function importJsonCandles(candles: unknown): {
  candles: Candle[];
  firstTimestamp: string;
  lastTimestamp: string;
} {
  if (!Array.isArray(candles)) {
    throw new Error('JSON import requires a candles array.');
  }

  // Historical data import is for simulation/backtesting only.
  assertNoCredentialData(candles);
  return validateCandles(candles);
}

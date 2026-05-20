import { calculateAtr } from '../indicators/atr.js';
import { calculateEma } from '../indicators/ema.js';
import { calculateMacd } from '../indicators/macd.js';
import { calculateRsi } from '../indicators/rsi.js';
import { calculateSma } from '../indicators/sma.js';
import { calculateSupportResistance } from '../indicators/supportResistance.js';
import type { Candle, IndicatorResult } from '../types/engine.js';

export function calculateIndicators(candles: Candle[]): IndicatorResult {
  const closes = candles.map((candle) => candle.close);
  const latest = candles[candles.length - 1];
  const sma = calculateSma(closes, 20);
  const ema = calculateEma(closes, 20);
  const rsi = calculateRsi(closes, 14);
  const macd = calculateMacd(closes);
  const atr = calculateAtr(candles, 14);
  const { support, resistance } = calculateSupportResistance(candles, 20);
  const averageVolume = candles.slice(-20).reduce((sum, candle) => sum + candle.volume, 0) / 20;
  const volumeCondition = latest.volume >= averageVolume ? 'above_average' : 'below_average';
  const emaTrend = latest.close >= ema ? 'bullish' : 'bearish';
  const volatilityPercent = (atr / latest.close) * 100;

  return {
    sma: Number(sma.toFixed(2)),
    ema: Number(ema.toFixed(2)),
    rsi: Number(rsi.toFixed(2)),
    macd,
    atr: Number(atr.toFixed(2)),
    support,
    resistance,
    volumeCondition,
    emaTrend,
    volatilityLevel: volatilityPercent > 3.5 ? 'high' : 'normal'
  };
}

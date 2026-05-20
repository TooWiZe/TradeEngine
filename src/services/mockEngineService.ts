import type {
  AuditLog,
  AuditLogStatus,
  AnalysisResult,
  BacktestResult,
  RiskLevel,
  SignalType,
  SimulationResult
} from '../types/engine';

type AuditInput = {
  type: string;
  symbol: string;
  event: string;
  details: string;
  status: AuditLogStatus;
};

const signals: SignalType[] = ['BUY', 'SELL', 'WAIT', 'AVOID'];

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min: number, max: number, decimals = 2) {
  return Number((Math.random() * (max - min) + min).toFixed(decimals));
}

function getRiskLevel(confidence: number): RiskLevel {
  if (confidence >= 75) return 'Low';
  if (confidence >= 60) return 'Medium';
  return 'High';
}

const reasoningOptions = [
  'EMA trend is bullish',
  'MACD shows bullish crossover',
  'RSI is within acceptable range',
  'Volume is above average',
  'Price is above support level',
  'ATR shows controlled volatility',
  'Cooldown rules are satisfied'
];

export function runMockAnalysis(): AnalysisResult {
  const signal = signals[randomInt(0, signals.length - 1)];
  const confidence = randomInt(40, 90);
  const startIndex = randomInt(0, reasoningOptions.length - 5);

  return {
    signal,
    confidence,
    riskLevel: getRiskLevel(confidence),
    reasoningSummary: reasoningOptions.slice(startIndex, startIndex + 5),
    invalidatingCondition: 'Signal is invalid if price closes below support.'
  };
}

export function runMockSimulation(): SimulationResult {
  const side: SimulationResult['side'] = Math.random() > 0.5 ? 'BUY' : 'SELL';
  const entryPrice = randomInt(3650000, 3810000);
  const movementPercent = randomFloat(-3.2, 4.8);
  const exitPrice = Math.round(entryPrice * (1 + movementPercent / 100));
  const stopLoss = Math.round(entryPrice * (side === 'BUY' ? 0.975 : 1.025));
  const takeProfit = Math.round(entryPrice * (side === 'BUY' ? 1.05 : 0.95));
  const directionalProfit =
    side === 'BUY' ? exitPrice - entryPrice : entryPrice - exitPrice;
  const profitLossPercent = Number(((directionalProfit / entryPrice) * 100).toFixed(2));

  return {
    id: `SIM-${randomInt(2000, 9999)}`,
    symbol: 'BTC/PHP',
    side,
    entryPrice,
    exitPrice,
    stopLoss,
    takeProfit,
    profitLoss: Math.round(directionalProfit * 0.055),
    profitLossPercent,
    result: profitLossPercent >= 0 ? 'WIN' : 'LOSS'
  };
}

export function runMockBacktest(): BacktestResult {
  const winRate = randomFloat(52, 68, 1);
  const lossRate = Number((100 - winRate).toFixed(1));

  return {
    winRate,
    lossRate,
    netProfitLoss: randomFloat(6, 24, 1),
    profitFactor: randomFloat(1.18, 2.35, 2),
    maxDrawdown: -randomFloat(3.5, 9.5, 1),
    totalSignals: randomInt(260, 620),
    averageWin: randomFloat(1.9, 4.2, 1),
    averageLoss: -randomFloat(0.9, 2.4, 1)
  };
}

export function createAuditLog({
  type,
  symbol,
  event,
  details,
  status
}: AuditInput): AuditLog {
  return {
    id: `AUD-${Date.now()}-${randomInt(100, 999)}`,
    time: new Date().toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }),
    type,
    symbol,
    event,
    details,
    status
  };
}

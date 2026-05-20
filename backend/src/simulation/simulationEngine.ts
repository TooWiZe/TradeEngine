import { mockCandles } from '../data/mockCandles.js';
import { evaluateRisk } from '../risk/riskEngine.js';
import type { SimulationResult } from '../types/engine.js';
import { HttpError } from '../utils/httpError.js';

export function runPaperSimulation(input: {
  symbol: string;
  side: 'BUY' | 'SELL';
  entryPrice: number;
  amount: number;
}): SimulationResult {
  const risk = evaluateRisk({
    confidence: 80,
    entryPrice: input.entryPrice,
    amount: input.amount,
    side: input.side
  });

  if (!risk.approved) {
    throw new HttpError(403, `Simulation blocked: ${risk.rejectionReasons.join(' ')}`);
  }

  // Paper simulation only. This function never calls an exchange and never creates an order.
  const latestClose = mockCandles[mockCandles.length - 1].close;
  const directionMultiplier = input.side === 'BUY' ? 1 : -1;
  const mockMovement = ((latestClose - input.entryPrice) / input.entryPrice) * directionMultiplier;
  const exitPrice = Math.round(input.entryPrice * (1 + mockMovement));
  const profitLossPercent = Number((mockMovement * 100).toFixed(2));
  const profitLoss = Number(((input.amount * profitLossPercent) / 100).toFixed(2));

  return {
    simulationId: `SIM-${Date.now()}`,
    symbol: input.symbol,
    side: input.side,
    entryPrice: input.entryPrice,
    exitPrice,
    stopLoss: risk.stopLoss,
    takeProfit: risk.takeProfit,
    profitLoss,
    profitLossPercent,
    result: profitLoss >= 0 ? 'WIN' : 'LOSS',
    timestamp: new Date().toISOString()
  };
}

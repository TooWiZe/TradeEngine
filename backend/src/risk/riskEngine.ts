import { engineConfig } from '../config/engineConfig.js';
import type { RiskResult } from '../types/engine.js';
import { getRiskLevel } from '../signal/signalEngine.js';

export function evaluateRisk(input: {
  confidence: number;
  entryPrice: number;
  amount: number;
  side: 'BUY' | 'SELL';
}): RiskResult {
  const rejectionReasons: string[] = [];

  if (engineConfig.killSwitchEnabled) rejectionReasons.push('Kill switch is active.');
  if (input.amount > engineConfig.maxTradeAmount) rejectionReasons.push('Amount exceeds max trade amount.');
  if (input.confidence < engineConfig.minimumConfidence) rejectionReasons.push('Confidence is below minimum threshold.');
  if (engineConfig.dailyLossLimit <= 0) rejectionReasons.push('Daily loss limit is exhausted.');
  if (engineConfig.cooldownMinutes > 0 && input.confidence < 55) rejectionReasons.push('Cooldown guard is active for weak signals.');
  if (engineConfig.stopLossPercent <= 0) rejectionReasons.push('Stop-loss percent must be greater than zero.');
  if (engineConfig.takeProfitPercent <= 0) rejectionReasons.push('Take-profit percent must be greater than zero.');

  const stopLoss =
    input.side === 'BUY'
      ? input.entryPrice * (1 - engineConfig.stopLossPercent / 100)
      : input.entryPrice * (1 + engineConfig.stopLossPercent / 100);
  const takeProfit =
    input.side === 'BUY'
      ? input.entryPrice * (1 + engineConfig.takeProfitPercent / 100)
      : input.entryPrice * (1 - engineConfig.takeProfitPercent / 100);

  return {
    approved: rejectionReasons.length === 0,
    riskLevel: rejectionReasons.length > 0 ? 'High' : getRiskLevel(input.confidence),
    rejectionReasons,
    stopLoss: Math.round(stopLoss),
    takeProfit: Math.round(takeProfit)
  };
}

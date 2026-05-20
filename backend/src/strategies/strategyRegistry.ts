import type { StrategyDefinition, StrategyVersion } from '../types/engine.js';
import { runV1BaselineStrategy } from './versions/v1BaselineStrategy.js';
import { runV11ConfidenceStrategy } from './versions/v11ConfidenceStrategy.js';
import { runV12RiskFilteredStrategy } from './versions/v12RiskFilteredStrategy.js';
import { runV13StopLossTakeProfitStrategy } from './versions/v13StopLossTakeProfitStrategy.js';

export const strategyDefinitions: StrategyDefinition[] = [
  {
    strategyId: 'v1.0',
    strategyName: 'V1.0 Baseline',
    version: '1.0',
    description: 'Baseline rule-based simulation strategy using the existing signal engine rules.'
  },
  {
    strategyId: 'v1.1',
    strategyName: 'V1.1 Confidence Weighted',
    version: '1.1',
    description: 'Weighted scoring strategy using RSI, EMA, MACD, volume, and support/resistance.'
  },
  {
    strategyId: 'v1.2',
    strategyName: 'V1.2 Risk Filtered',
    version: '1.2',
    description: 'Confidence-weighted strategy with stricter confidence and volatility filters.'
  },
  {
    strategyId: 'v1.3',
    strategyName: 'V1.3 Stop-Loss / Take-Profit',
    version: '1.3',
    description: 'Risk-filtered strategy with simulated stop-loss and take-profit exit tracking.'
  }
];

export const strategyHandlers = {
  'v1.0': runV1BaselineStrategy,
  'v1.1': runV11ConfidenceStrategy,
  'v1.2': runV12RiskFilteredStrategy,
  'v1.3': runV13StopLossTakeProfitStrategy
} as const;

export function listStrategies() {
  return strategyDefinitions;
}

export function getStrategyDefinition(strategyId: string): StrategyDefinition | undefined {
  return strategyDefinitions.find((strategy) => strategy.strategyId === strategyId);
}

export function isStrategyVersion(strategyId: string): strategyId is StrategyVersion {
  return strategyId in strategyHandlers;
}

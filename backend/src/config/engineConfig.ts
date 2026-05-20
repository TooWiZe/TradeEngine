import dotenv from 'dotenv';
import type { EngineConfig } from '../types/engine.js';

dotenv.config();

function envFlag(name: string, fallback: boolean) {
  const value = process.env[name];
  if (value === undefined) return fallback;
  return value.toLowerCase() === 'true';
}

export const engineConfig: EngineConfig = {
  engineMode: 'SIMULATION_ONLY',
  engineStatus: 'RUNNING',
  liveTradingEnabled: false,
  withdrawalsEnabled: false,
  exchangeConnectionEnabled: false,
  minimumConfidence: 70,
  stopLossPercent: 2,
  takeProfitPercent: 4,
  maxTradeAmount: 1000,
  dailyLossLimit: 300,
  cooldownMinutes: 15,
  killSwitchEnabled: false,
  currentSignal: 'WAIT',
  confidence: 50
};

export const serverConfig = {
  host: '127.0.0.1',
  port: 4000,
  allowedOrigins: [
    process.env.FRONTEND_ORIGIN ?? 'http://127.0.0.1:5173',
    'http://localhost:5173'
  ]
};

export function assertSafeStartup() {
  // The backend is intentionally simulation-only. Any live trading/exchange/withdrawal
  // flag is treated as a startup error, not a feature toggle.
  const unsafeFlags = [
    ['ENGINE_MODE', process.env.ENGINE_MODE, process.env.ENGINE_MODE && process.env.ENGINE_MODE !== 'SIMULATION_ONLY'],
    ['engineConfig.liveTradingEnabled', String(engineConfig.liveTradingEnabled), engineConfig.liveTradingEnabled],
    ['engineConfig.withdrawalsEnabled', String(engineConfig.withdrawalsEnabled), engineConfig.withdrawalsEnabled],
    [
      'engineConfig.exchangeConnectionEnabled',
      String(engineConfig.exchangeConnectionEnabled),
      engineConfig.exchangeConnectionEnabled
    ],
    ['LIVE_TRADING_ENABLED', process.env.LIVE_TRADING_ENABLED, envFlag('LIVE_TRADING_ENABLED', false)],
    ['WITHDRAWALS_ENABLED', process.env.WITHDRAWALS_ENABLED, envFlag('WITHDRAWALS_ENABLED', false)],
    ['ENABLE_LIVE_TRADING', process.env.ENABLE_LIVE_TRADING, envFlag('ENABLE_LIVE_TRADING', false)],
    ['ENABLE_WITHDRAWALS', process.env.ENABLE_WITHDRAWALS, envFlag('ENABLE_WITHDRAWALS', false)],
    [
      'EXCHANGE_CONNECTION_ENABLED',
      process.env.EXCHANGE_CONNECTION_ENABLED,
      envFlag('EXCHANGE_CONNECTION_ENABLED', false)
    ]
  ];

  const unsafe = unsafeFlags.find(([, , isUnsafe]) => Boolean(isUnsafe));
  if (unsafe) {
    throw new Error(
      `${unsafe[0]}=${unsafe[1]} is not allowed. Backend startup rejected because this service is SIMULATION_ONLY.`
    );
  }

  if (serverConfig.host !== '127.0.0.1') {
    throw new Error('Backend host must remain 127.0.0.1 for local simulation-only development.');
  }
}

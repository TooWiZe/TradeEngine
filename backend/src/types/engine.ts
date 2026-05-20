export type EngineMode = 'SIMULATION_ONLY' | 'BACKTEST_MODE' | 'OFFLINE';

export type EngineStatus = 'RUNNING' | 'PAUSED' | 'DISABLED' | 'ERROR';

export type SignalType = 'BUY' | 'SELL' | 'WAIT' | 'AVOID';

export type RiskLevel = 'Low' | 'Medium' | 'High';

export type EngineConfig = {
  engineMode: EngineMode;
  engineStatus: EngineStatus;
  liveTradingEnabled: boolean;
  withdrawalsEnabled: boolean;
  exchangeConnectionEnabled: boolean;
  minimumConfidence: number;
  stopLossPercent: number;
  takeProfitPercent: number;
  maxTradeAmount: number;
  dailyLossLimit: number;
  cooldownMinutes: number;
  killSwitchEnabled: boolean;
  currentSignal: SignalType;
  confidence: number;
};

export type Candle = {
  timestamp: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export type HistoricalDataset = {
  datasetId: string;
  symbol: string;
  timeframe: string;
  candleCount: number;
  firstTimestamp: string;
  lastTimestamp: string;
  importedAt: string;
  status: 'IMPORTED';
};

export type HistoricalImportResult = HistoricalDataset;

export type HistoricalDatasetPreview = HistoricalDataset & {
  preview: {
    first: Candle[];
    last: Candle[];
  };
};

export type IndicatorResult = {
  sma: number;
  ema: number;
  rsi: number;
  macd: {
    macd: number;
    signal: number;
    histogram: number;
    bullish: boolean;
  };
  atr: number;
  support: number;
  resistance: number;
  volumeCondition: 'above_average' | 'below_average';
  emaTrend: 'bullish' | 'bearish';
  volatilityLevel: 'normal' | 'high';
};

export type SignalResult = {
  symbol: string;
  timeframe: string;
  signal: SignalType;
  confidence: number;
  riskLevel: RiskLevel;
  indicators: IndicatorResult;
  reasoningSummary: string[];
  invalidatingCondition: string;
  timestamp: string;
  engineMode: EngineMode;
};

export type RiskResult = {
  approved: boolean;
  riskLevel: RiskLevel;
  rejectionReasons: string[];
  stopLoss: number;
  takeProfit: number;
};

export type SimulationResult = {
  simulationId: string;
  symbol: string;
  side: Extract<SignalType, 'BUY' | 'SELL'>;
  entryPrice: number;
  exitPrice: number;
  stopLoss: number;
  takeProfit: number;
  profitLoss: number;
  profitLossPercent: number;
  result: 'WIN' | 'LOSS';
  timestamp: string;
};

export type BacktestResult = {
  datasetId?: string;
  symbol: string;
  timeframe: string;
  totalCandles: number;
  winRate: number;
  lossRate: number;
  netProfitLoss: number;
  profitFactor: number;
  maxDrawdown: number;
  totalSignals: number;
  averageWin: number;
  averageLoss: number;
  period: string;
  timestamp: string;
  simulationOnly: true;
  label: 'SIMULATION/BACKTEST ONLY';
};

export type StrategyVersion = 'v1.0' | 'v1.1' | 'v1.2' | 'v1.3';

export type StrategyDefinition = {
  strategyId: StrategyVersion;
  strategyName: string;
  version: string;
  description: string;
};

export type StrategyRunResult = {
  strategyId: StrategyVersion;
  strategyName: string;
  version: string;
  signal: SignalType;
  confidence: number;
  riskLevel: RiskLevel;
  reasoningSummary: string[];
  invalidatingCondition: string;
  exitReason?: 'TAKE_PROFIT' | 'STOP_LOSS' | 'END_OF_PERIOD_CLOSE';
};

export type StrategyBacktestResult = {
  strategyId: StrategyVersion;
  strategyName: string;
  version: string;
  datasetId?: string;
  symbol: string;
  timeframe: string;
  period: string;
  totalCandles: number;
  totalSignals: number;
  winRate: number;
  lossRate: number;
  netProfitLoss: number;
  profitFactor: number;
  maxDrawdown: number;
  averageWin: number;
  averageLoss: number;
  timestamp: string;
  simulationOnly: true;
  label: 'SIMULATION/BACKTEST ONLY';
};

export type StrategyMetricSummary = {
  strategyId: StrategyVersion;
  strategyName: string;
  version: string;
  datasetId?: string;
  symbol: string;
  timeframe: string;
  totalCandles: number;
  totalSignals: number;
  winRate: number;
  lossRate: number;
  netProfitLoss: number;
  profitFactor: number;
  maxDrawdown: number;
  averageWin: number;
  averageLoss: number;
  score: number;
  ranking: number;
  timestamp: string;
};

export type StrategyComparisonResult = {
  results: StrategyMetricSummary[];
  ranking: StrategyMetricSummary[];
  bestStrategy?: StrategyMetricSummary;
  worstStrategy?: StrategyMetricSummary;
  notes: string[];
  timestamp: string;
};

export type EvaluationRunRequest = {
  symbol: string;
  timeframe: string;
  period: string;
  datasetId?: string;
  strategyIds?: string[];
  notes?: string;
};

export type EvaluationSummary = {
  totalStrategies: number;
  totalSignals: number;
  bestWinRate: number;
  bestProfitFactor: number;
  lowestDrawdown: number;
  highestScore: number;
  recommendedForFurtherTesting: string;
  warning: string;
};

export type EvaluationRunResult = {
  evaluationId: string;
  symbol: string;
  timeframe: string;
  period: string;
  datasetId?: string;
  strategyIds: string[];
  startedAt: string;
  completedAt: string;
  bestStrategy: string;
  worstStrategy: string;
  results: StrategyComparisonResult[];
  summary: EvaluationSummary;
  simulationOnly: true;
};

export type EvaluationExportFormat = 'json' | 'csv';

export type StrategyTuningNote = {
  id: string;
  strategyId: string;
  evaluationId?: string;
  note: string;
  createdAt: string;
  createdBy: 'LOCAL_USER';
};

export type EvaluationReport = {
  evaluationId: string;
  datasetUsed: string;
  symbol: string;
  timeframe: string;
  period: string;
  strategyVersionsTested: string[];
  bestStrategy: string;
  worstStrategy: string;
  rankingTable: StrategyMetricSummary[];
  summary: EvaluationSummary;
  tuningNotes: StrategyTuningNote[];
  simulationOnly: true;
  disclaimer: string;
  exportedAt: string;
};

export type StudyStatus = 'ACTIVE' | 'COMPLETED' | 'PAUSED' | 'CANCELLED';

export type StudyDayStatus = 'PENDING' | 'COMPLETED' | 'SKIPPED';

export type StudyRunRequest = {
  title: string;
  symbol: string;
  timeframe: string;
  period: string;
  datasetId?: string;
  strategyIds?: string[];
  durationDays: number;
  notes?: string;
};

export type StudyRecord = {
  studyId: string;
  title: string;
  symbol: string;
  timeframe: string;
  period: string;
  datasetId?: string;
  strategyIds: string[];
  durationDays: number;
  status: StudyStatus;
  startedAt: string;
  completedAt?: string;
  notes?: string;
  simulationOnly: true;
};

export type StudyDayRecord = {
  dayId: string;
  studyId: string;
  dayNumber: number;
  status: StudyDayStatus;
  evaluationId?: string;
  date: string;
  bestStrategy?: string;
  worstStrategy?: string;
  highestScore?: number;
  winRate?: number;
  profitFactor?: number;
  maxDrawdown?: number;
  totalSignals?: number;
  riskIncidents: string[];
  notes?: string;
  completedAt?: string;
};

export type StudySummary = {
  studyId: string;
  totalDays: number;
  completedDays: number;
  skippedDays: number;
  averageWinRate: number;
  averageProfitFactor: number;
  worstDrawdown: number;
  bestStrategyOverall: string;
  mostConsistentStrategy: string;
  totalSignals: number;
  riskIncidentCount: number;
  readinessAssessment: 'NOT_READY' | 'NEEDS_MORE_TESTING' | 'PROMISING_FOR_REVIEW';
  warning: string;
};

export type StudyReport = {
  study: StudyRecord;
  days: StudyDayRecord[];
  summary: StudySummary;
  recommendation: string;
  simulationOnly: true;
  disclaimer: string;
  exportedAt: string;
};

export type AuditLog = {
  id: string;
  timestamp: string;
  type: string;
  symbol: string;
  event: string;
  details: string;
  status: 'success' | 'warning' | 'error' | 'info' | 'blocked';
};

export type EngineMode = 'SIMULATION_ONLY' | 'BACKTEST_MODE' | 'OFFLINE';

export type EngineStatus = 'RUNNING' | 'PAUSED' | 'DISABLED' | 'ERROR';

export type SignalType = 'BUY' | 'SELL' | 'WAIT' | 'AVOID';

export type RiskLevel = 'Low' | 'Medium' | 'High';

export type MarketDataMode = 'MOCK_ONLY' | 'ONLINE_READ_ONLY' | 'OFFLINE_CACHE';

export type MarketDataProvider = 'MOCK' | 'BINANCE_PUBLIC' | 'COINGECKO_PUBLIC';

export type MarketDataSource = 'MOCK' | 'ONLINE_READ_ONLY' | 'CACHE';

export type MarketDataCandle = Candle & {
  source: MarketDataProvider;
  symbol: string;
  timeframe: string;
};

export type MarketDataPrice = {
  symbol: string;
  price: number;
  source: MarketDataProvider;
  timestamp: string;
  simulationOnly: true;
  warning?: string;
};

export type MarketDataStatus = {
  mode: MarketDataMode;
  onlineEnabled: boolean;
  provider: MarketDataProvider;
  cacheStatus: 'EMPTY' | 'READY';
  simulationOnly: true;
  lastFetchedAt?: string;
  fallbackReason?: string;
};

export type MarketDataCacheSummary = {
  entries: Array<{
    symbol: string;
    timeframe: string;
    provider: MarketDataProvider;
    lastFetchedAt: string;
    candleCount: number;
    latestClose?: number;
    fallbackReason?: string;
  }>;
  entryCount: number;
  lastFetchedAt?: string;
  cacheStatus: 'EMPTY' | 'READY';
};

export type EngineState = {
  engineMode: EngineMode;
  engineStatus: EngineStatus;
  killSwitchEnabled: boolean;
  currentSignal: SignalType;
  confidence: number;
  riskLevel: RiskLevel;
  cooldownActive: boolean;
};

export type AuditLogStatus =
  | 'approved'
  | 'running'
  | 'warning'
  | 'success'
  | 'info'
  | 'disabled'
  | 'error'
  | 'blocked';

export type AuditLog = {
  id: string;
  time: string;
  type: string;
  symbol: string;
  event: string;
  details: string;
  status: AuditLogStatus;
};

export type SimulationResult = {
  id: string;
  simulationId?: string;
  symbol: string;
  side: Extract<SignalType, 'BUY' | 'SELL'>;
  entryPrice: number;
  exitPrice: number;
  stopLoss: number;
  takeProfit: number;
  profitLoss: number;
  profitLossPercent: number;
  result: 'WIN' | 'LOSS';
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

export type HistoricalImportPayload = {
  symbol: string;
  timeframe: string;
  candles: unknown[];
};

export type BacktestResult = {
  datasetId?: string;
  symbol?: string;
  timeframe?: string;
  totalCandles?: number;
  winRate: number;
  lossRate: number;
  netProfitLoss: number;
  profitFactor: number;
  maxDrawdown: number;
  totalSignals: number;
  averageWin: number;
  averageLoss: number;
  period?: string;
  timestamp?: string;
  simulationOnly?: true;
  label?: 'SIMULATION/BACKTEST ONLY';
  marketDataSource?: MarketDataSource | 'DATASET';
  warning?: string;
};

export type StrategyVersion = 'v1.0' | 'v1.1' | 'v1.2' | 'v1.3';

export type StrategyDefinition = {
  strategyId: StrategyVersion;
  strategyName: string;
  version: string;
  description: string;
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

export type EvaluationListItem = {
  evaluationId: string;
  symbol: string;
  timeframe: string;
  period: string;
  datasetId?: string;
  strategyCount: number;
  bestStrategy: string;
  worstStrategy: string;
  highestScore: number;
  completedAt: string;
};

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

export type AnalysisResult = {
  symbol?: string;
  timeframe?: string;
  signal: SignalType;
  confidence: number;
  riskLevel: RiskLevel;
  indicators?: IndicatorResult;
  reasoningSummary: string[];
  invalidatingCondition: string;
  timestamp?: string;
  engineMode?: EngineMode;
  marketDataSource?: MarketDataSource;
  warning?: string;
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
  currentSignal?: SignalType;
  confidence?: number;
};

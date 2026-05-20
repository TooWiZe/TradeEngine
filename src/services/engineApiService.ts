import type {
  AnalysisResult,
  AuditLog,
  BacktestResult,
  EngineConfig,
  EngineMode,
  EvaluationListItem,
  EvaluationReport,
  EvaluationRunRequest,
  EvaluationRunResult,
  HistoricalDataset,
  HistoricalDatasetPreview,
  HistoricalImportPayload,
  HistoricalImportResult,
  MarketDataCacheSummary,
  MarketDataCandle,
  MarketDataMode,
  MarketDataPrice,
  MarketDataSource,
  MarketDataStatus,
  SimulationResult,
  StudyDayRecord,
  StudyRecord,
  StudyReport,
  StudyRunRequest,
  StudySummary,
  StrategyTuningNote,
  StrategyBacktestResult,
  StrategyComparisonResult,
  StrategyDefinition,
  StrategyVersion
} from '../types/engine';

const API_BASE_URL =
  import.meta.env.VITE_ENGINE_API_URL || 'http://127.0.0.1:4000';

type ApiEnvelope<T> = {
  success: boolean;
  data?: T;
  error?: string;
  timestamp?: string;
  status?: string;
  engineMode?: EngineMode;
};

type AnalyzePayload = {
  symbol: string;
  timeframe: string;
  marketDataSource?: MarketDataSource;
};

type SimulationPayload = {
  symbol: string;
  side: 'BUY' | 'SELL';
  entryPrice: number;
  amount: number;
};

type BacktestPayload = {
  symbol: string;
  timeframe: string;
  period: string;
  datasetId?: string;
  marketDataSource?: MarketDataSource;
};

type BackendAuditLog = Omit<AuditLog, 'time'> & {
  timestamp: string;
};

type StrategyBacktestPayload = {
  strategyId: StrategyVersion;
  symbol: string;
  timeframe: string;
  period: string;
  datasetId?: string;
};

type StrategyComparePayload = {
  strategyIds: StrategyVersion[];
  symbol: string;
  timeframe: string;
  period: string;
  datasetId?: string;
};

type StrategyCompareAllPayload = Omit<StrategyComparePayload, 'strategyIds'>;

export type StudyDetailResponse = {
  study: StudyRecord;
  days: StudyDayRecord[];
  summary: StudySummary;
};

export type StudyDayActionResponse = {
  day: StudyDayRecord;
  summary: StudySummary;
};

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {})
    }
  });

  const payload = (await response.json().catch(() => ({
    success: false,
    error: 'Invalid API response'
  }))) as ApiEnvelope<T>;

  if (!response.ok || payload.success === false) {
    throw new Error(payload.error ?? `Engine API request failed with ${response.status}`);
  }

  return (payload.data ?? payload) as T;
}

function toTime(timestamp: string) {
  return new Date(timestamp).toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

export function getHealth() {
  return request<{
    success: true;
    status: 'OK';
    engineMode: EngineMode;
    engineStatus: string;
    timestamp: string;
  }>('/api/health');
}

export function analyzeMarket(payload: AnalyzePayload) {
  return request<AnalysisResult>('/api/engine/analyze', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function runSimulation(payload: SimulationPayload) {
  const result = await request<Omit<SimulationResult, 'id'> & { simulationId: string }>(
    '/api/engine/simulate',
    {
      method: 'POST',
      body: JSON.stringify(payload)
    }
  );

  return {
    ...result,
    id: result.simulationId
  };
}

export function runBacktest(payload: BacktestPayload) {
  return request<BacktestResult>('/api/engine/backtest', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function getMarketDataStatus() {
  return request<MarketDataStatus>('/api/market-data/status');
}

export function getMarketPrice(symbol: string) {
  return request<MarketDataPrice>(`/api/market-data/price?symbol=${encodeURIComponent(symbol)}`);
}

export function getMarketCandles(symbol: string, timeframe: string, limit: number) {
  return request<MarketDataCandle[]>(
    `/api/market-data/candles?symbol=${encodeURIComponent(symbol)}&timeframe=${encodeURIComponent(
      timeframe
    )}&limit=${encodeURIComponent(String(limit))}`
  );
}

export function syncMarketData(payload: { symbol?: string; timeframe?: string; limit?: number } = {}) {
  return request<{
    symbol: string;
    timeframe: string;
    candles: number;
    price: number;
    warnings: string[];
    cache: MarketDataCacheSummary;
    simulationOnly: true;
  }>('/api/market-data/sync', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function getMarketDataCache() {
  return request<MarketDataCacheSummary>('/api/market-data/cache');
}

export function updateMarketDataMode(mode: MarketDataMode) {
  return request<MarketDataStatus>('/api/market-data/mode', {
    method: 'POST',
    body: JSON.stringify({ mode })
  });
}

export async function getCsvTemplate() {
  const response = await fetch(`${API_BASE_URL}/api/historical/templates/csv`);
  if (!response.ok) {
    throw new Error(`CSV template request failed with ${response.status}`);
  }

  return response.text();
}

export function importHistoricalJson(payload: HistoricalImportPayload) {
  return request<HistoricalImportResult>('/api/historical/import/json', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function getHistoricalDatasets() {
  return request<HistoricalDataset[]>('/api/historical/datasets');
}

export function getHistoricalDataset(datasetId: string) {
  return request<HistoricalDatasetPreview>(`/api/historical/datasets/${encodeURIComponent(datasetId)}`);
}

export function deleteHistoricalDataset(datasetId: string) {
  return request<{ datasetId: string; deleted: boolean }>(
    `/api/historical/datasets/${encodeURIComponent(datasetId)}`,
    {
      method: 'DELETE'
    }
  );
}

export function getStrategies() {
  return request<StrategyDefinition[]>('/api/strategies');
}

export function getStrategy(strategyId: StrategyVersion) {
  return request<StrategyDefinition>(`/api/strategies/${encodeURIComponent(strategyId)}`);
}

export function runStrategyBacktest(payload: StrategyBacktestPayload) {
  return request<StrategyBacktestResult>('/api/strategies/backtest', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function compareStrategies(payload: StrategyComparePayload) {
  return request<StrategyComparisonResult>('/api/strategies/compare', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function compareAllStrategies(payload: StrategyCompareAllPayload) {
  return request<StrategyComparisonResult>('/api/strategies/compare-all', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function runEvaluation(payload: EvaluationRunRequest) {
  return request<EvaluationRunResult>('/api/evaluations/run', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function getEvaluations() {
  return request<EvaluationListItem[]>('/api/evaluations');
}

export function getEvaluation(evaluationId: string) {
  return request<EvaluationRunResult>(`/api/evaluations/${encodeURIComponent(evaluationId)}`);
}

export function deleteEvaluation(evaluationId: string) {
  return request<{ evaluationId: string; deleted: boolean }>(
    `/api/evaluations/${encodeURIComponent(evaluationId)}`,
    {
      method: 'DELETE'
    }
  );
}

export async function exportEvaluationJson(evaluationId: string) {
  const response = await fetch(
    `${API_BASE_URL}/api/evaluations/${encodeURIComponent(evaluationId)}/export/json`
  );
  if (!response.ok) {
    throw new Error(`Evaluation JSON export failed with ${response.status}`);
  }

  return (await response.json()) as EvaluationReport;
}

export async function exportEvaluationCsv(evaluationId: string) {
  const response = await fetch(
    `${API_BASE_URL}/api/evaluations/${encodeURIComponent(evaluationId)}/export/csv`
  );
  if (!response.ok) {
    throw new Error(`Evaluation CSV export failed with ${response.status}`);
  }

  return response.text();
}

export function addEvaluationTuningNote(
  evaluationId: string,
  payload: { strategyId: string; note: string }
) {
  return request<StrategyTuningNote>(
    `/api/evaluations/${encodeURIComponent(evaluationId)}/tuning-notes`,
    {
      method: 'POST',
      body: JSON.stringify(payload)
    }
  );
}

export function getEvaluationTuningNotes(evaluationId: string) {
  return request<StrategyTuningNote[]>(
    `/api/evaluations/${encodeURIComponent(evaluationId)}/tuning-notes`
  );
}

export function createStudy(payload: StudyRunRequest) {
  return request<{ study: StudyRecord; days: StudyDayRecord[] }>('/api/studies', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function getStudies() {
  return request<StudyRecord[]>('/api/studies');
}

export function getStudy(studyId: string) {
  return request<StudyDetailResponse>(`/api/studies/${encodeURIComponent(studyId)}`);
}

export function runStudyDay(studyId: string, payload: { dayNumber: number; notes?: string }) {
  return request<StudyDayActionResponse>(`/api/studies/${encodeURIComponent(studyId)}/run-day`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function skipStudyDay(studyId: string, payload: { dayNumber: number; notes?: string }) {
  return request<StudyDayActionResponse>(`/api/studies/${encodeURIComponent(studyId)}/skip-day`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function updateStudyNotes(studyId: string, payload: { notes: string }) {
  return request<StudyRecord>(`/api/studies/${encodeURIComponent(studyId)}/notes`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
}

export function updateStudyDayNotes(
  studyId: string,
  dayNumber: number,
  payload: { notes: string }
) {
  return request<StudyDayRecord>(
    `/api/studies/${encodeURIComponent(studyId)}/day/${encodeURIComponent(String(dayNumber))}/notes`,
    {
      method: 'PUT',
      body: JSON.stringify(payload)
    }
  );
}

export function pauseStudy(studyId: string) {
  return request<StudyRecord>(`/api/studies/${encodeURIComponent(studyId)}/pause`, {
    method: 'POST'
  });
}

export function resumeStudy(studyId: string) {
  return request<StudyRecord>(`/api/studies/${encodeURIComponent(studyId)}/resume`, {
    method: 'POST'
  });
}

export function completeStudy(studyId: string) {
  return request<StudyRecord>(`/api/studies/${encodeURIComponent(studyId)}/complete`, {
    method: 'POST'
  });
}

export function deleteStudy(studyId: string) {
  return request<{ studyId: string; deleted: boolean }>(
    `/api/studies/${encodeURIComponent(studyId)}`,
    {
      method: 'DELETE'
    }
  );
}

export async function exportStudyJson(studyId: string) {
  const response = await fetch(`${API_BASE_URL}/api/studies/${encodeURIComponent(studyId)}/export/json`);
  if (!response.ok) {
    throw new Error(`Study JSON export failed with ${response.status}`);
  }

  return (await response.json()) as StudyReport;
}

export async function exportStudyCsv(studyId: string) {
  const response = await fetch(`${API_BASE_URL}/api/studies/${encodeURIComponent(studyId)}/export/csv`);
  if (!response.ok) {
    throw new Error(`Study CSV export failed with ${response.status}`);
  }

  return response.text();
}

export function getEngineConfig() {
  return request<EngineConfig>('/api/engine/config');
}

export function updateEngineConfig(payload: Partial<EngineConfig>) {
  return request<EngineConfig>('/api/engine/config', {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
}

export async function getAuditLogs() {
  const logs = await request<BackendAuditLog[]>('/api/engine/audit');

  return logs.map((log) => ({
    ...log,
    time: toTime(log.timestamp)
  }));
}

export function activateKillSwitch() {
  return request<EngineConfig>('/api/engine/kill-switch', {
    method: 'POST'
  });
}

export function resetEngine() {
  return request<EngineConfig>('/api/engine/reset', {
    method: 'POST'
  });
}

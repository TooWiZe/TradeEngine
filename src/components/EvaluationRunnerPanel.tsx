import {
  ClipboardList,
  Download,
  FileJson,
  Loader2,
  Play,
  RefreshCcw,
  Save,
  Trash2
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import Card from './Card';
import Badge from './Badge';
import {
  addEvaluationTuningNote,
  deleteEvaluation,
  exportEvaluationCsv,
  exportEvaluationJson,
  getEvaluation,
  getEvaluations,
  getEvaluationTuningNotes,
  getHistoricalDatasets,
  getStrategies,
  runEvaluation
} from '../services/engineApiService';
import type {
  EvaluationListItem,
  EvaluationRunResult,
  HistoricalDataset,
  StrategyDefinition,
  StrategyMetricSummary,
  StrategyTuningNote
} from '../types/engine';

type EvaluationRunnerPanelProps = {
  connectionMode: 'BACKEND_API' | 'FRONTEND_MOCK';
  apiStatus: 'ONLINE' | 'OFFLINE' | 'CHECKING';
  onAuditRefresh: () => Promise<void>;
};

const backendRequiredMessage =
  'Evaluation Runner requires the local backend API. Frontend mock fallback cannot store evaluations.';

const fallbackStrategies: StrategyDefinition[] = [
  {
    strategyId: 'v1.0',
    strategyName: 'V1.0 Baseline',
    version: '1.0',
    description: 'Baseline rule-based simulation strategy.'
  },
  {
    strategyId: 'v1.1',
    strategyName: 'V1.1 Confidence Weighted',
    version: '1.1',
    description: 'Weighted technical indicator strategy.'
  },
  {
    strategyId: 'v1.2',
    strategyName: 'V1.2 Risk Filtered',
    version: '1.2',
    description: 'Stricter confidence and volatility filter strategy.'
  },
  {
    strategyId: 'v1.3',
    strategyName: 'V1.3 Stop-Loss / Take-Profit',
    version: '1.3',
    description: 'Simulated stop-loss and take-profit strategy.'
  }
];

function formatDate(timestamp: string) {
  return new Date(timestamp).toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function saveTextFile(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function MetricBlock({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-white/10 bg-black/20 p-4">
      <p className="text-xs uppercase tracking-[0.16em] text-engine-muted">{label}</p>
      <p className="mt-2 text-lg font-semibold text-slate-50">{value}</p>
    </div>
  );
}

function StrategySummaryCard({
  title,
  metric
}: {
  title: string;
  metric?: StrategyMetricSummary;
}) {
  return (
    <div className="rounded-lg border border-white/10 bg-black/20 p-4">
      <p className="text-xs uppercase tracking-[0.16em] text-engine-muted">{title}</p>
      {metric ? (
        <>
          <p className="mt-2 text-lg font-semibold text-slate-50">{metric.strategyName}</p>
          <div className="mt-3 grid gap-2 text-sm text-slate-300 sm:grid-cols-2">
            <span>Score {metric.score}</span>
            <span>Rank #{metric.ranking}</span>
            <span>Win {metric.winRate}%</span>
            <span>Drawdown {metric.maxDrawdown}%</span>
          </div>
        </>
      ) : (
        <p className="mt-3 text-sm text-engine-muted">No evaluation selected.</p>
      )}
    </div>
  );
}

export default function EvaluationRunnerPanel({
  connectionMode,
  apiStatus,
  onAuditRefresh
}: EvaluationRunnerPanelProps) {
  const [symbol, setSymbol] = useState('BTC/PHP');
  const [timeframe, setTimeframe] = useState('15m');
  const [period, setPeriod] = useState('30D');
  const [notes, setNotes] = useState('');
  const [datasets, setDatasets] = useState<HistoricalDataset[]>([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState('');
  const [strategies, setStrategies] = useState<StrategyDefinition[]>(fallbackStrategies);
  const [selectedStrategyIds, setSelectedStrategyIds] = useState<string[]>(
    fallbackStrategies.map((strategy) => strategy.strategyId)
  );
  const [history, setHistory] = useState<EvaluationListItem[]>([]);
  const [selectedEvaluation, setSelectedEvaluation] = useState<EvaluationRunResult | null>(null);
  const [tuningNotes, setTuningNotes] = useState<StrategyTuningNote[]>([]);
  const [noteStrategyId, setNoteStrategyId] = useState('v1.0');
  const [noteText, setNoteText] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const backendOnline = connectionMode === 'BACKEND_API' && apiStatus === 'ONLINE';
  const selectedDataset = useMemo(
    () => datasets.find((dataset) => dataset.datasetId === selectedDatasetId),
    [datasets, selectedDatasetId]
  );
  const comparison = selectedEvaluation?.results[0];

  const loadEvaluationContext = async () => {
    if (!backendOnline) {
      setErrorMessage(backendRequiredMessage);
      setHistory([]);
      setSelectedEvaluation(null);
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      const [nextDatasets, nextStrategies, nextHistory] = await Promise.all([
        getHistoricalDatasets(),
        getStrategies(),
        getEvaluations()
      ]);
      setDatasets(nextDatasets);
      setStrategies(nextStrategies);
      setHistory(nextHistory);
      setSelectedStrategyIds((current) =>
        current.length > 0 ? current : nextStrategies.map((strategy) => strategy.strategyId)
      );
      await onAuditRefresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : backendRequiredMessage);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadEvaluationContext();
  }, [backendOnline]);

  useEffect(() => {
    if (selectedDataset) {
      setSymbol(selectedDataset.symbol);
      setTimeframe(selectedDataset.timeframe);
    }
  }, [selectedDataset]);

  const loadEvaluationDetails = async (evaluationId: string) => {
    if (!backendOnline) return;

    try {
      const [evaluation, nextNotes] = await Promise.all([
        getEvaluation(evaluationId),
        getEvaluationTuningNotes(evaluationId)
      ]);
      setSelectedEvaluation(evaluation);
      setTuningNotes(nextNotes);
      setNoteStrategyId(evaluation.strategyIds[0] ?? '');
      setErrorMessage('');
      await onAuditRefresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Evaluation details failed.');
    }
  };

  const toggleStrategy = (strategyId: string) => {
    setSelectedStrategyIds((current) =>
      current.includes(strategyId)
        ? current.filter((id) => id !== strategyId)
        : [...current, strategyId]
    );
  };

  const handleRunEvaluation = async () => {
    if (!backendOnline) {
      setErrorMessage(backendRequiredMessage);
      return;
    }
    if (selectedStrategyIds.length === 0) {
      setErrorMessage('Select at least one strategy version before running an evaluation.');
      return;
    }

    setIsRunning(true);
    setErrorMessage('');
    setStatusMessage('');

    try {
      const result = await runEvaluation({
        symbol,
        timeframe,
        period,
        datasetId: selectedDatasetId || undefined,
        strategyIds: selectedStrategyIds,
        notes: notes.trim() || undefined
      });
      setSelectedEvaluation(result);
      setTuningNotes([]);
      setNoteStrategyId(result.strategyIds[0] ?? '');
      setStatusMessage(`Evaluation ${result.evaluationId} completed with ${result.summary.highestScore} top score.`);
      setHistory(await getEvaluations());
      await onAuditRefresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Evaluation run failed.');
      await onAuditRefresh().catch(() => undefined);
    } finally {
      setIsRunning(false);
    }
  };

  const handleDeleteEvaluation = async (evaluationId: string) => {
    if (!backendOnline) return;

    try {
      await deleteEvaluation(evaluationId);
      if (selectedEvaluation?.evaluationId === evaluationId) {
        setSelectedEvaluation(null);
        setTuningNotes([]);
      }
      setHistory(await getEvaluations());
      setStatusMessage(`Deleted evaluation ${evaluationId}.`);
      await onAuditRefresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Evaluation delete failed.');
    }
  };

  const handleExportJson = async () => {
    if (!selectedEvaluation) return;

    setIsExporting(true);
    try {
      const report = await exportEvaluationJson(selectedEvaluation.evaluationId);
      saveTextFile(
        `${selectedEvaluation.evaluationId}-report.json`,
        JSON.stringify(report, null, 2),
        'application/json'
      );
      await onAuditRefresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'JSON export failed.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportCsv = async () => {
    if (!selectedEvaluation) return;

    setIsExporting(true);
    try {
      const csv = await exportEvaluationCsv(selectedEvaluation.evaluationId);
      saveTextFile(`${selectedEvaluation.evaluationId}-ranking.csv`, csv, 'text/csv');
      await onAuditRefresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'CSV export failed.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleAddNote = async () => {
    if (!selectedEvaluation || !noteStrategyId || !noteText.trim()) return;

    try {
      const tuningNote = await addEvaluationTuningNote(selectedEvaluation.evaluationId, {
        strategyId: noteStrategyId,
        note: noteText.trim()
      });
      setTuningNotes((current) => [tuningNote, ...current]);
      setNoteText('');
      await onAuditRefresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Tuning note failed.');
    }
  };

  return (
    <Card>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="section-kicker">Evaluation Runner</p>
          <h2 className="section-title">Repeatable Strategy Evaluation</h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-engine-muted">
            Simulation-only evaluation. No real trades are placed.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant={backendOnline ? 'success' : 'warning'}>
            {backendOnline ? 'Local backend online' : 'Backend required'}
          </Badge>
          <Badge variant="info">
            {selectedDataset ? `Dataset ${selectedDataset.datasetId}` : 'Mock candles'}
          </Badge>
        </div>
      </div>

      {!backendOnline ? (
        <div className="mt-5 rounded-lg border border-amber-400/25 bg-amber-400/10 p-4 text-sm font-semibold leading-6 text-amber-100">
          {backendRequiredMessage}
        </div>
      ) : null}

      <div className="mt-5 rounded-lg border border-red-400/25 bg-red-400/10 p-4 text-sm font-semibold leading-6 text-red-100">
        Evaluation results are for simulation-only strategy review. They are not financial advice and do not execute real trades.
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
        <div className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold text-slate-50">Evaluation Setup</h3>
            <button
              type="button"
              onClick={loadEvaluationContext}
              disabled={!backendOnline || isLoading}
              className="focus-ring inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isLoading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCcw size={14} />}
              Refresh
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-sm text-slate-300">
              <span className="mb-2 block text-xs uppercase tracking-[0.16em] text-engine-muted">Symbol</span>
              <input
                value={symbol}
                onChange={(event) => setSymbol(event.target.value)}
                className="w-full rounded-md border border-white/10 bg-black/30 px-3 py-2 text-sm text-slate-100 outline-none focus:border-sky-400/50"
              />
            </label>
            <label className="text-sm text-slate-300">
              <span className="mb-2 block text-xs uppercase tracking-[0.16em] text-engine-muted">Timeframe</span>
              <select
                value={timeframe}
                onChange={(event) => setTimeframe(event.target.value)}
                className="w-full rounded-md border border-white/10 bg-black/30 px-3 py-2 text-sm text-slate-100 outline-none focus:border-sky-400/50"
              >
                <option value="5m">5m</option>
                <option value="15m">15m</option>
                <option value="1h">1h</option>
                <option value="4h">4h</option>
              </select>
            </label>
            <label className="text-sm text-slate-300">
              <span className="mb-2 block text-xs uppercase tracking-[0.16em] text-engine-muted">Period</span>
              <select
                value={period}
                onChange={(event) => setPeriod(event.target.value)}
                className="w-full rounded-md border border-white/10 bg-black/30 px-3 py-2 text-sm text-slate-100 outline-none focus:border-sky-400/50"
              >
                <option value="7D">7D</option>
                <option value="30D">30D</option>
                <option value="90D">90D</option>
              </select>
            </label>
          </div>

          <label className="mt-4 block text-sm text-slate-300">
            <span className="mb-2 block text-xs uppercase tracking-[0.16em] text-engine-muted">Dataset Selector</span>
            <select
              value={selectedDatasetId}
              onChange={(event) => setSelectedDatasetId(event.target.value)}
              disabled={!backendOnline}
              className="w-full rounded-md border border-white/10 bg-black/30 px-3 py-2 text-sm text-slate-100 outline-none focus:border-sky-400/50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <option value="">Mock candle fallback</option>
              {datasets.map((dataset) => (
                <option key={dataset.datasetId} value={dataset.datasetId}>
                  {dataset.datasetId} | {dataset.symbol} | {dataset.timeframe}
                </option>
              ))}
            </select>
          </label>

          <div className="mt-4">
            <p className="text-xs uppercase tracking-[0.16em] text-engine-muted">Strategy Multi-Select</p>
            <div className="mt-3 grid gap-2">
              {strategies.map((strategy) => {
                const selected = selectedStrategyIds.includes(strategy.strategyId);
                return (
                  <button
                    key={strategy.strategyId}
                    type="button"
                    onClick={() => toggleStrategy(strategy.strategyId)}
                    className={`focus-ring rounded-lg border p-3 text-left text-sm transition ${
                      selected
                        ? 'border-sky-400/50 bg-sky-400/10'
                        : 'border-white/10 bg-black/20 hover:bg-white/[0.04]'
                    }`}
                  >
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-50">{strategy.strategyName}</span>
                      <Badge variant={selected ? 'success' : 'neutral'}>{selected ? 'Selected' : 'Available'}</Badge>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <label className="mt-4 block text-sm text-slate-300">
            <span className="mb-2 block text-xs uppercase tracking-[0.16em] text-engine-muted">Notes</span>
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              className="min-h-[92px] w-full resize-y rounded-lg border border-white/10 bg-black/30 p-3 text-sm text-slate-100 outline-none focus:border-sky-400/50"
              placeholder="Initial comparison run"
            />
          </label>

          <button
            type="button"
            onClick={handleRunEvaluation}
            disabled={!backendOnline || isRunning || selectedStrategyIds.length === 0}
            className="focus-ring mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md border border-green-400/30 bg-green-400/10 px-4 py-3 text-sm font-semibold text-green-200 transition hover:bg-green-400/15 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isRunning ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
            {isRunning ? 'Running Evaluation' : 'Run Evaluation'}
          </button>

          {statusMessage ? (
            <div className="mt-3 rounded-lg border border-green-400/25 bg-green-400/10 p-3 text-sm text-green-100">
              {statusMessage}
            </div>
          ) : null}
          {errorMessage ? (
            <div className="mt-3 rounded-lg border border-red-400/25 bg-red-400/10 p-3 text-sm text-red-100">
              {errorMessage}
            </div>
          ) : null}
        </div>

        <div className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold text-slate-50">Evaluation History</h3>
            <Badge variant="info">{history.length} stored</Badge>
          </div>
          <div className="mt-4 grid gap-3">
            {history.length > 0 ? (
              history.map((item) => (
                <div key={item.evaluationId} className="rounded-lg border border-white/10 bg-black/20 p-4">
                  <button
                    type="button"
                    onClick={() => loadEvaluationDetails(item.evaluationId)}
                    className="focus-ring block w-full rounded-md text-left"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs text-slate-200">{item.evaluationId}</span>
                      <span className="text-xs text-engine-muted">{formatDate(item.completedAt)}</span>
                    </div>
                    <div className="mt-3 grid gap-2 text-sm sm:grid-cols-4">
                      <span className="text-slate-200">Best {item.bestStrategy}</span>
                      <span className="text-slate-200">Score {item.highestScore}</span>
                      <span className="text-slate-200">{item.datasetId ?? 'Mock candles'}</span>
                      <span className="text-slate-200">{item.strategyCount} strategies</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteEvaluation(item.evaluationId)}
                    disabled={!backendOnline}
                    className="focus-ring mt-3 inline-flex items-center gap-2 rounded-md border border-red-400/30 bg-red-400/10 px-3 py-2 text-xs font-semibold text-red-200 transition hover:bg-red-400/15 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              ))
            ) : (
              <div className="rounded-lg border border-white/10 bg-black/20 p-4 text-sm text-engine-muted">
                No stored evaluations yet.
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold text-slate-50">Evaluation Report</h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                disabled={!selectedEvaluation || isExporting}
                className="focus-ring inline-flex items-center gap-2 rounded-md border border-sky-400/30 bg-sky-400/10 px-3 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-400/15 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <FileJson size={14} /> Export JSON
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={!selectedEvaluation || isExporting}
                className="focus-ring inline-flex items-center gap-2 rounded-md border border-sky-400/30 bg-sky-400/10 px-3 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-400/15 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Download size={14} /> Export CSV
              </button>
            </div>
          </div>

          {selectedEvaluation ? (
            <>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <MetricBlock label="Selected Dataset" value={selectedEvaluation.datasetId ?? 'Mock candles'} />
                <MetricBlock label="Total Signals" value={selectedEvaluation.summary.totalSignals} />
                <MetricBlock label="Best Win Rate" value={`${selectedEvaluation.summary.bestWinRate}%`} />
                <MetricBlock label="Highest Score" value={selectedEvaluation.summary.highestScore} />
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <StrategySummaryCard title="Best Strategy" metric={comparison?.bestStrategy} />
                <StrategySummaryCard title="Worst Strategy" metric={comparison?.worstStrategy} />
              </div>

              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead className="border-b border-white/10 text-xs uppercase tracking-[0.16em] text-engine-muted">
                    <tr>
                      <th className="py-3 pr-4">Rank</th>
                      <th className="px-4 py-3">Strategy</th>
                      <th className="px-4 py-3">Version</th>
                      <th className="px-4 py-3">Signals</th>
                      <th className="px-4 py-3">Win</th>
                      <th className="px-4 py-3">Loss</th>
                      <th className="px-4 py-3">Net P/L</th>
                      <th className="px-4 py-3">PF</th>
                      <th className="px-4 py-3">Drawdown</th>
                      <th className="py-3 pl-4">Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {comparison?.ranking.map((result) => (
                      <tr key={result.strategyId} className="transition hover:bg-white/[0.04]">
                        <td className="py-4 pr-4 text-slate-200">#{result.ranking}</td>
                        <td className="px-4 py-4 text-slate-200">{result.strategyName}</td>
                        <td className="px-4 py-4 text-slate-200">{result.version}</td>
                        <td className="px-4 py-4 text-slate-200">{result.totalSignals}</td>
                        <td className="px-4 py-4 text-slate-200">{result.winRate}%</td>
                        <td className="px-4 py-4 text-slate-200">{result.lossRate}%</td>
                        <td className="px-4 py-4 text-slate-200">{result.netProfitLoss}%</td>
                        <td className="px-4 py-4 text-slate-200">{result.profitFactor}</td>
                        <td className="px-4 py-4 text-slate-200">{result.maxDrawdown}%</td>
                        <td className="py-4 pl-4 font-semibold text-slate-50">{result.score}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="mt-4 rounded-lg border border-white/10 bg-black/20 p-6 text-center text-sm text-engine-muted">
              Run or select an evaluation to view the ranking table and strategy metrics.
            </div>
          )}
        </div>

        <div className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
          <div className="mb-4 flex items-center gap-2">
            <ClipboardList size={16} className="text-sky-300" />
            <h3 className="font-semibold text-slate-50">Strategy Tuning Log</h3>
          </div>

          <div className="grid gap-3">
            <select
              value={noteStrategyId}
              onChange={(event) => setNoteStrategyId(event.target.value)}
              disabled={!selectedEvaluation}
              className="w-full rounded-md border border-white/10 bg-black/30 px-3 py-2 text-sm text-slate-100 outline-none focus:border-sky-400/50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {(selectedEvaluation?.strategyIds ?? selectedStrategyIds).map((strategyId) => (
                <option key={strategyId} value={strategyId}>
                  {strategyId}
                </option>
              ))}
            </select>
            <textarea
              value={noteText}
              onChange={(event) => setNoteText(event.target.value)}
              disabled={!selectedEvaluation}
              className="min-h-[96px] w-full resize-y rounded-lg border border-white/10 bg-black/30 p-3 text-sm text-slate-100 outline-none focus:border-sky-400/50 disabled:cursor-not-allowed disabled:opacity-45"
              placeholder="Tighter risk filter reduced drawdown but lowered total signal count."
            />
            <button
              type="button"
              onClick={handleAddNote}
              disabled={!selectedEvaluation || !noteStrategyId || !noteText.trim()}
              className="focus-ring inline-flex items-center justify-center gap-2 rounded-md border border-green-400/30 bg-green-400/10 px-3 py-2 text-sm font-semibold text-green-200 transition hover:bg-green-400/15 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Save size={15} /> Add Tuning Note
            </button>
          </div>

          <div className="mt-4 grid gap-3">
            {tuningNotes.length > 0 ? (
              tuningNotes.map((note) => (
                <div key={note.id} className="rounded-lg border border-white/10 bg-black/20 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="info">{note.strategyId}</Badge>
                    <span className="text-xs text-engine-muted">{formatDate(note.createdAt)}</span>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-slate-300">{note.note}</p>
                </div>
              ))
            ) : (
              <div className="rounded-lg border border-white/10 bg-black/20 p-4 text-sm text-engine-muted">
                No tuning notes for the selected evaluation.
              </div>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}

import {
  Download,
  FileJson,
  Loader2,
  Pause,
  Play,
  RefreshCcw,
  Save,
  SkipForward,
  SquareCheckBig,
  Trash2
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import Card from './Card';
import Badge, { type BadgeVariant } from './Badge';
import {
  completeStudy,
  createStudy,
  deleteStudy,
  exportStudyCsv,
  exportStudyJson,
  getHistoricalDatasets,
  getStrategies,
  getStudies,
  getStudy,
  pauseStudy,
  resumeStudy,
  runStudyDay,
  skipStudyDay,
  updateStudyDayNotes,
  updateStudyNotes,
  type StudyDetailResponse
} from '../services/engineApiService';
import type { HistoricalDataset, StrategyDefinition, StudyDayRecord, StudyRecord } from '../types/engine';

type StudyModePanelProps = {
  connectionMode: 'BACKEND_API' | 'FRONTEND_MOCK';
  apiStatus: 'ONLINE' | 'OFFLINE' | 'CHECKING';
  onAuditRefresh: () => Promise<void>;
};

const backendRequiredMessage =
  'Study Mode requires the local backend API. Frontend mock fallback cannot store study records.';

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

function formatDate(timestamp?: string) {
  if (!timestamp) return 'Not set';

  return new Date(timestamp).toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatMetric(value?: number, suffix = '') {
  return value === undefined ? '-' : `${value}${suffix}`;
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

function readinessVariant(readiness?: string): BadgeVariant {
  if (readiness === 'PROMISING_FOR_REVIEW') return 'success';
  if (readiness === 'NOT_READY') return 'danger';
  return 'warning';
}

function statusVariant(status: string): BadgeVariant {
  if (status === 'ACTIVE' || status === 'COMPLETED') return 'success';
  if (status === 'PAUSED' || status === 'SKIPPED') return 'warning';
  if (status === 'CANCELLED') return 'danger';
  return 'neutral';
}

function SummaryBlock({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-white/10 bg-black/20 p-4">
      <p className="text-xs uppercase tracking-[0.16em] text-engine-muted">{label}</p>
      <p className="mt-2 text-lg font-semibold text-slate-50">{value}</p>
    </div>
  );
}

export default function StudyModePanel({
  connectionMode,
  apiStatus,
  onAuditRefresh
}: StudyModePanelProps) {
  const [title, setTitle] = useState('BTC/PHP 30-Day Engine Evaluation');
  const [symbol, setSymbol] = useState('BTC/PHP');
  const [timeframe, setTimeframe] = useState('15m');
  const [period, setPeriod] = useState('30D');
  const [durationDays, setDurationDays] = useState(30);
  const [notes, setNotes] = useState('Controlled simulation-only evaluation.');
  const [studyNotesDraft, setStudyNotesDraft] = useState('');
  const [datasets, setDatasets] = useState<HistoricalDataset[]>([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState('');
  const [strategies, setStrategies] = useState<StrategyDefinition[]>(fallbackStrategies);
  const [selectedStrategyIds, setSelectedStrategyIds] = useState<string[]>(
    fallbackStrategies.map((strategy) => strategy.strategyId)
  );
  const [studies, setStudies] = useState<StudyRecord[]>([]);
  const [progressByStudy, setProgressByStudy] = useState<Record<string, number>>({});
  const [selectedStudy, setSelectedStudy] = useState<StudyDetailResponse | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [busyDay, setBusyDay] = useState<number | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const backendOnline = connectionMode === 'BACKEND_API' && apiStatus === 'ONLINE';
  const selectedDataset = useMemo(
    () => datasets.find((dataset) => dataset.datasetId === selectedDatasetId),
    [datasets, selectedDatasetId]
  );
  const progressPercent = selectedStudy
    ? Math.round((selectedStudy.summary.completedDays / selectedStudy.study.durationDays) * 100)
    : 0;

  const loadStudyContext = async () => {
    if (!backendOnline) {
      setErrorMessage(backendRequiredMessage);
      setStudies([]);
      setSelectedStudy(null);
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      const [nextDatasets, nextStrategies, nextStudies] = await Promise.all([
        getHistoricalDatasets(),
        getStrategies(),
        getStudies()
      ]);
      const detailResults = await Promise.all(
        nextStudies.map((study) => getStudy(study.studyId).catch(() => null))
      );
      setDatasets(nextDatasets);
      setStrategies(nextStrategies);
      setSelectedStrategyIds((current) =>
        current.length > 0 ? current : nextStrategies.map((strategy) => strategy.strategyId)
      );
      setStudies(nextStudies);
      setProgressByStudy(
        detailResults.reduce<Record<string, number>>((accumulator, detail) => {
          if (detail) {
            accumulator[detail.study.studyId] = detail.summary.completedDays;
          }
          return accumulator;
        }, {})
      );
      await onAuditRefresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : backendRequiredMessage);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadStudyContext();
  }, [backendOnline]);

  useEffect(() => {
    if (selectedDataset) {
      setSymbol(selectedDataset.symbol);
      setTimeframe(selectedDataset.timeframe);
    }
  }, [selectedDataset]);

  const loadStudyDetails = async (studyId: string) => {
    if (!backendOnline) return;

    try {
      const detail = await getStudy(studyId);
      setSelectedStudy(detail);
      setStudyNotesDraft(detail.study.notes ?? '');
      setProgressByStudy((current) => ({
        ...current,
        [detail.study.studyId]: detail.summary.completedDays
      }));
      setErrorMessage('');
      await onAuditRefresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Study detail load failed.');
    }
  };

  const refreshSelectedStudy = async () => {
    if (selectedStudy) {
      await loadStudyDetails(selectedStudy.study.studyId);
    }
  };

  const toggleStrategy = (strategyId: string) => {
    setSelectedStrategyIds((current) =>
      current.includes(strategyId)
        ? current.filter((id) => id !== strategyId)
        : [...current, strategyId]
    );
  };

  const handleCreateStudy = async () => {
    if (!backendOnline) {
      setErrorMessage(backendRequiredMessage);
      return;
    }
    if (selectedStrategyIds.length === 0) {
      setErrorMessage('Select at least one strategy version before creating a study.');
      return;
    }

    setIsCreating(true);
    setErrorMessage('');
    setStatusMessage('');

    try {
      const created = await createStudy({
        title,
        symbol,
        timeframe,
        period,
        datasetId: selectedDatasetId || undefined,
        strategyIds: selectedStrategyIds,
        durationDays,
        notes: notes.trim() || undefined
      });
      setStatusMessage(`Created study ${created.study.studyId}.`);
      setStudies(await getStudies());
      await loadStudyDetails(created.study.studyId);
      await onAuditRefresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Study creation failed.');
      await onAuditRefresh().catch(() => undefined);
    } finally {
      setIsCreating(false);
    }
  };

  const handleRunDay = async (day: StudyDayRecord) => {
    if (!selectedStudy) return;

    setBusyDay(day.dayNumber);
    setErrorMessage('');

    try {
      const result = await runStudyDay(selectedStudy.study.studyId, {
        dayNumber: day.dayNumber,
        notes: day.notes
      });
      setSelectedStudy((current) =>
        current
          ? {
              ...current,
              days: current.days.map((candidate) =>
                candidate.dayNumber === result.day.dayNumber ? result.day : candidate
              ),
              summary: result.summary
            }
          : current
      );
      setProgressByStudy((current) => ({
        ...current,
        [selectedStudy.study.studyId]: result.summary.completedDays
      }));
      setStudies(await getStudies());
      setStatusMessage(`Completed study day ${day.dayNumber}.`);
      await onAuditRefresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Study day run failed.');
      await onAuditRefresh().catch(() => undefined);
    } finally {
      setBusyDay(null);
    }
  };

  const handleSkipDay = async (day: StudyDayRecord) => {
    if (!selectedStudy) return;

    const nextNotes = window.prompt('Notes for skipped day', day.notes ?? 'No valid data available.');
    if (nextNotes === null) return;

    setBusyDay(day.dayNumber);
    setErrorMessage('');

    try {
      const result = await skipStudyDay(selectedStudy.study.studyId, {
        dayNumber: day.dayNumber,
        notes: nextNotes
      });
      setSelectedStudy((current) =>
        current
          ? {
              ...current,
              days: current.days.map((candidate) =>
                candidate.dayNumber === result.day.dayNumber ? result.day : candidate
              ),
              summary: result.summary
            }
          : current
      );
      setProgressByStudy((current) => ({
        ...current,
        [selectedStudy.study.studyId]: result.summary.completedDays
      }));
      setStudies(await getStudies());
      setStatusMessage(`Skipped study day ${day.dayNumber}.`);
      await onAuditRefresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Study day skip failed.');
    } finally {
      setBusyDay(null);
    }
  };

  const handleUpdateDayNotes = async (day: StudyDayRecord) => {
    if (!selectedStudy) return;

    const nextNotes = window.prompt('Day notes', day.notes ?? '');
    if (nextNotes === null) return;

    try {
      const updated = await updateStudyDayNotes(selectedStudy.study.studyId, day.dayNumber, {
        notes: nextNotes
      });
      setSelectedStudy((current) =>
        current
          ? {
              ...current,
              days: current.days.map((candidate) =>
                candidate.dayNumber === updated.dayNumber ? updated : candidate
              )
            }
          : current
      );
      await onAuditRefresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Day note update failed.');
    }
  };

  const handleUpdateStudyNotes = async () => {
    if (!selectedStudy) return;

    try {
      const study = await updateStudyNotes(selectedStudy.study.studyId, { notes: studyNotesDraft });
      setSelectedStudy((current) => (current ? { ...current, study } : current));
      setStudies(await getStudies());
      setStatusMessage('Study notes updated.');
      await onAuditRefresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Study note update failed.');
    }
  };

  const handleStudyStatusAction = async (action: 'pause' | 'resume' | 'complete') => {
    if (!selectedStudy) return;

    try {
      const study =
        action === 'pause'
          ? await pauseStudy(selectedStudy.study.studyId)
          : action === 'resume'
            ? await resumeStudy(selectedStudy.study.studyId)
            : await completeStudy(selectedStudy.study.studyId);
      setSelectedStudy((current) => (current ? { ...current, study } : current));
      setStudies(await getStudies());
      await refreshSelectedStudy();
      await onAuditRefresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : `Study ${action} failed.`);
    }
  };

  const handleDeleteStudy = async () => {
    if (!selectedStudy) return;

    try {
      await deleteStudy(selectedStudy.study.studyId);
      setSelectedStudy(null);
      setStudyNotesDraft('');
      setStudies(await getStudies());
      setStatusMessage('Study deleted from local memory.');
      await onAuditRefresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Study delete failed.');
    }
  };

  const handleExportJson = async () => {
    if (!selectedStudy) return;

    setIsExporting(true);
    try {
      const report = await exportStudyJson(selectedStudy.study.studyId);
      saveTextFile(
        `${selectedStudy.study.studyId}-report.json`,
        JSON.stringify(report, null, 2),
        'application/json'
      );
      await onAuditRefresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Study JSON export failed.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportCsv = async () => {
    if (!selectedStudy) return;

    setIsExporting(true);
    try {
      const csv = await exportStudyCsv(selectedStudy.study.studyId);
      saveTextFile(`${selectedStudy.study.studyId}-days.csv`, csv, 'text/csv');
      await onAuditRefresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Study CSV export failed.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Card>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="section-kicker">30-Day Study Mode</p>
          <h2 className="section-title">Daily Evaluation Tracker</h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-engine-muted">
            30-Day Study Mode is for simulation-only engine evaluation. It does not place trades,
            does not connect to an exchange, and does not provide financial advice.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant={backendOnline ? 'success' : 'warning'}>
            {backendOnline ? 'Local study API ready' : 'Backend required'}
          </Badge>
          <Badge variant={readinessVariant(selectedStudy?.summary.readinessAssessment)}>
            {selectedStudy?.summary.readinessAssessment ?? 'NEEDS_MORE_TESTING'}
          </Badge>
        </div>
      </div>

      {!backendOnline ? (
        <div className="mt-5 rounded-lg border border-amber-400/25 bg-amber-400/10 p-4 text-sm font-semibold leading-6 text-amber-100">
          {backendRequiredMessage}
        </div>
      ) : null}

      <div className="mt-5 rounded-lg border border-red-400/25 bg-red-400/10 p-4 text-sm font-semibold leading-6 text-red-100">
        Study results are simulation-only observations. They must never be treated as guaranteed
        profit or approval for real trading.
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
        <div className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold text-slate-50">Study Setup</h3>
            <button
              type="button"
              onClick={loadStudyContext}
              disabled={!backendOnline || isLoading}
              className="focus-ring inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isLoading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCcw size={14} />}
              Refresh
            </button>
          </div>

          <label className="block text-sm text-slate-300">
            <span className="mb-2 block text-xs uppercase tracking-[0.16em] text-engine-muted">Study Title</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              className="w-full rounded-md border border-white/10 bg-black/30 px-3 py-2 text-sm text-slate-100 outline-none focus:border-sky-400/50"
            />
          </label>

          <div className="mt-4 grid gap-3 sm:grid-cols-4">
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
            <label className="text-sm text-slate-300">
              <span className="mb-2 block text-xs uppercase tracking-[0.16em] text-engine-muted">Duration</span>
              <input
                type="number"
                min={7}
                max={90}
                value={durationDays}
                onChange={(event) => setDurationDays(Number(event.target.value))}
                className="w-full rounded-md border border-white/10 bg-black/30 px-3 py-2 text-sm text-slate-100 outline-none focus:border-sky-400/50"
              />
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
              <option value="">Mock candles</option>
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
            <span className="mb-2 block text-xs uppercase tracking-[0.16em] text-engine-muted">Study Notes</span>
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              className="min-h-[92px] w-full resize-y rounded-lg border border-white/10 bg-black/30 p-3 text-sm text-slate-100 outline-none focus:border-sky-400/50"
            />
          </label>

          <button
            type="button"
            onClick={handleCreateStudy}
            disabled={!backendOnline || isCreating || selectedStrategyIds.length === 0}
            className="focus-ring mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md border border-green-400/30 bg-green-400/10 px-4 py-3 text-sm font-semibold text-green-200 transition hover:bg-green-400/15 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isCreating ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
            {isCreating ? 'Creating Study' : 'Create Study'}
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
            <h3 className="font-semibold text-slate-50">Study List</h3>
            <Badge variant="info">{studies.length} stored</Badge>
          </div>
          <div className="mt-4 grid gap-3">
            {studies.length > 0 ? (
              studies.map((study) => (
                <button
                  key={study.studyId}
                  type="button"
                  onClick={() => loadStudyDetails(study.studyId)}
                  className={`focus-ring rounded-lg border p-4 text-left transition ${
                    selectedStudy?.study.studyId === study.studyId
                      ? 'border-sky-400/50 bg-sky-400/10'
                      : 'border-white/10 bg-black/20 hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-50">{study.title}</span>
                    <Badge variant={statusVariant(study.status)}>{study.status}</Badge>
                  </div>
                  <div className="mt-3 grid gap-2 text-sm sm:grid-cols-4">
                    <span className="font-mono text-xs text-slate-300">{study.studyId}</span>
                    <span className="text-slate-200">{study.symbol}</span>
                    <span className="text-slate-200">{study.datasetId ?? 'Mock candles'}</span>
                      <span className="text-slate-200">
                      {getStudyDaysLabel(selectedStudy, progressByStudy, study)}
                    </span>
                  </div>
                </button>
              ))
            ) : (
              <div className="rounded-lg border border-white/10 bg-black/20 p-4 text-sm text-engine-muted">
                No local study records yet.
              </div>
            )}
          </div>
        </div>
      </div>

      {selectedStudy ? (
        <>
          <div className="mt-5 rounded-lg border border-white/10 bg-engine-card/70 p-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-semibold text-slate-50">{selectedStudy.study.title}</h3>
                  <Badge variant={statusVariant(selectedStudy.study.status)}>{selectedStudy.study.status}</Badge>
                </div>
                <div className="mt-3 grid gap-2 text-sm text-slate-300 sm:grid-cols-2 lg:grid-cols-4">
                  <span>Dataset: {selectedStudy.study.datasetId ?? 'Mock candles'}</span>
                  <span>Strategies: {selectedStudy.study.strategyIds.join(', ')}</span>
                  <span>Started: {formatDate(selectedStudy.study.startedAt)}</span>
                  <span>Period: {selectedStudy.study.period}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleStudyStatusAction('pause')}
                  disabled={selectedStudy.study.status !== 'ACTIVE'}
                  className="focus-ring inline-flex items-center gap-2 rounded-md border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-400/15 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Pause size={14} /> Pause
                </button>
                <button
                  type="button"
                  onClick={() => handleStudyStatusAction('resume')}
                  disabled={selectedStudy.study.status !== 'PAUSED'}
                  className="focus-ring inline-flex items-center gap-2 rounded-md border border-green-400/30 bg-green-400/10 px-3 py-2 text-xs font-semibold text-green-200 transition hover:bg-green-400/15 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Play size={14} /> Resume
                </button>
                <button
                  type="button"
                  onClick={() => handleStudyStatusAction('complete')}
                  disabled={selectedStudy.study.status === 'COMPLETED'}
                  className="focus-ring inline-flex items-center gap-2 rounded-md border border-sky-400/30 bg-sky-400/10 px-3 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-400/15 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <SquareCheckBig size={14} /> Complete
                </button>
                <button
                  type="button"
                  onClick={handleDeleteStudy}
                  className="focus-ring inline-flex items-center gap-2 rounded-md border border-red-400/30 bg-red-400/10 px-3 py-2 text-xs font-semibold text-red-200 transition hover:bg-red-400/15"
                >
                  <Trash2 size={14} /> Delete
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  disabled={isExporting}
                  className="focus-ring inline-flex items-center gap-2 rounded-md border border-sky-400/30 bg-sky-400/10 px-3 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-400/15 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <FileJson size={14} /> Export JSON
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={isExporting}
                  className="focus-ring inline-flex items-center gap-2 rounded-md border border-sky-400/30 bg-sky-400/10 px-3 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-400/15 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Download size={14} /> Export CSV
                </button>
              </div>
            </div>

            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-[0.16em] text-engine-muted">
                <span>Progress</span>
                <span>{selectedStudy.summary.completedDays} / {selectedStudy.study.durationDays}</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full border border-white/10 bg-black/30">
                <div
                  className="h-full rounded-full bg-sky-400 transition-all"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-7">
              <SummaryBlock label="Completed Days" value={selectedStudy.summary.completedDays} />
              <SummaryBlock label="Avg Win Rate" value={`${selectedStudy.summary.averageWinRate}%`} />
              <SummaryBlock label="Avg Profit Factor" value={selectedStudy.summary.averageProfitFactor} />
              <SummaryBlock label="Worst Drawdown" value={`${selectedStudy.summary.worstDrawdown}%`} />
              <SummaryBlock label="Best Strategy" value={selectedStudy.summary.bestStrategyOverall} />
              <SummaryBlock label="Risk Incidents" value={selectedStudy.summary.riskIncidentCount} />
              <SummaryBlock label="Readiness" value={selectedStudy.summary.readinessAssessment} />
            </div>

            <div className="mt-5 grid gap-3 lg:grid-cols-[1fr_auto]">
              <textarea
                value={studyNotesDraft}
                onChange={(event) => setStudyNotesDraft(event.target.value)}
                className="min-h-[84px] w-full resize-y rounded-lg border border-white/10 bg-black/30 p-3 text-sm text-slate-100 outline-none focus:border-sky-400/50"
                placeholder="Study-level observations"
              />
              <button
                type="button"
                onClick={handleUpdateStudyNotes}
                className="focus-ring inline-flex items-center justify-center gap-2 rounded-md border border-green-400/30 bg-green-400/10 px-4 py-2 text-sm font-semibold text-green-200 transition hover:bg-green-400/15"
              >
                <Save size={15} /> Save Notes
              </button>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto rounded-lg border border-white/10 bg-engine-card/70 p-4">
            <h3 className="font-semibold text-slate-50">Daily Tracker</h3>
            <table className="mt-4 w-full min-w-[1180px] text-left text-sm">
              <thead className="border-b border-white/10 text-xs uppercase tracking-[0.16em] text-engine-muted">
                <tr>
                  <th className="py-3 pr-4">Day</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Evaluation ID</th>
                  <th className="px-4 py-3">Best Strategy</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Win Rate</th>
                  <th className="px-4 py-3">Profit Factor</th>
                  <th className="px-4 py-3">Drawdown</th>
                  <th className="px-4 py-3">Signals</th>
                  <th className="px-4 py-3">Risk Incidents</th>
                  <th className="px-4 py-3">Notes</th>
                  <th className="py-3 pl-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {selectedStudy.days.map((day) => (
                  <tr key={day.dayId} className="transition hover:bg-white/[0.04]">
                    <td className="py-4 pr-4 text-slate-200">Day {day.dayNumber}</td>
                    <td className="px-4 py-4">
                      <Badge variant={statusVariant(day.status)}>{day.status}</Badge>
                    </td>
                    <td className="px-4 py-4 font-mono text-xs text-slate-300">{day.evaluationId ?? '-'}</td>
                    <td className="px-4 py-4 text-slate-200">{day.bestStrategy ?? '-'}</td>
                    <td className="px-4 py-4 text-slate-200">{formatMetric(day.highestScore)}</td>
                    <td className="px-4 py-4 text-slate-200">{formatMetric(day.winRate, '%')}</td>
                    <td className="px-4 py-4 text-slate-200">{formatMetric(day.profitFactor)}</td>
                    <td className="px-4 py-4 text-slate-200">{formatMetric(day.maxDrawdown, '%')}</td>
                    <td className="px-4 py-4 text-slate-200">{formatMetric(day.totalSignals)}</td>
                    <td className="px-4 py-4 text-slate-200">{day.riskIncidents.join('; ') || '-'}</td>
                    <td className="px-4 py-4 text-slate-200">{day.notes || '-'}</td>
                    <td className="py-4 pl-4">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleRunDay(day)}
                          disabled={
                            selectedStudy.study.status !== 'ACTIVE' ||
                            day.status === 'COMPLETED' ||
                            busyDay === day.dayNumber
                          }
                          className="focus-ring inline-flex items-center gap-2 rounded-md border border-green-400/30 bg-green-400/10 px-3 py-2 text-xs font-semibold text-green-200 transition hover:bg-green-400/15 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          {busyDay === day.dayNumber ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
                          Run Day
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSkipDay(day)}
                          disabled={day.status === 'COMPLETED' || busyDay === day.dayNumber}
                          className="focus-ring inline-flex items-center gap-2 rounded-md border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-400/15 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <SkipForward size={14} /> Skip Day
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateDayNotes(day)}
                          className="focus-ring inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
                        >
                          <Save size={14} /> Notes
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </Card>
  );
}

function getStudyDaysLabel(
  selectedStudy: StudyDetailResponse | null,
  progressByStudy: Record<string, number>,
  study: StudyRecord
) {
  if (selectedStudy?.study.studyId === study.studyId) {
    return `${selectedStudy.summary.completedDays} / ${study.durationDays} days`;
  }

  return `${progressByStudy[study.studyId] ?? 0} / ${study.durationDays} days`;
}

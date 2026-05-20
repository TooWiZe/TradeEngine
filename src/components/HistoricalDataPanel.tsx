import { Database, Eye, FileText, Loader2, Play, RefreshCcw, Trash2, Upload } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import Card from './Card';
import Badge from './Badge';
import {
  deleteHistoricalDataset,
  getCsvTemplate,
  getHistoricalDataset,
  getHistoricalDatasets,
  importHistoricalJson,
  runBacktest
} from '../services/engineApiService';
import type { BacktestResult, HistoricalDataset, HistoricalDatasetPreview } from '../types/engine';

type HistoricalDataPanelProps = {
  connectionMode: 'BACKEND_API' | 'FRONTEND_MOCK';
  apiStatus: 'ONLINE' | 'OFFLINE' | 'CHECKING';
  onBacktestComplete: (result: BacktestResult) => void;
  onAuditRefresh: () => Promise<void>;
};

const backendRequiredMessage =
  'Historical data import requires the local backend API. Frontend mock fallback cannot import datasets.';

function buildSampleJson() {
  const candles = Array.from({ length: 30 }, (_, index) => {
    const totalMinutes = index * 15;
    const hour = 9 + Math.floor(totalMinutes / 60);
    const minute = totalMinutes % 60;
    const timestamp = `2026-05-20T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00+08:00`;
    const open = 3500000 + index * 4200;
    const close = open + (index % 4 === 0 ? -1800 : 2600);

    return {
      timestamp,
      open,
      high: Math.max(open, close) + 5200,
      low: Math.min(open, close) - 4800,
      close,
      volume: Number((12.45 + index * 0.27).toFixed(2))
    };
  });

  return JSON.stringify(
    {
      symbol: 'BTC/PHP',
      timeframe: '15m',
      candles
    },
    null,
    2
  );
}

function formatTimestamp(timestamp: string) {
  return new Date(timestamp).toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export default function HistoricalDataPanel({
  connectionMode,
  apiStatus,
  onBacktestComplete,
  onAuditRefresh
}: HistoricalDataPanelProps) {
  const [jsonText, setJsonText] = useState('');
  const [datasets, setDatasets] = useState<HistoricalDataset[]>([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState('');
  const [preview, setPreview] = useState<HistoricalDatasetPreview | null>(null);
  const [csvTemplate, setCsvTemplate] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isBacktesting, setIsBacktesting] = useState(false);

  const backendOnline = connectionMode === 'BACKEND_API' && apiStatus === 'ONLINE';
  const selectedDataset = useMemo(
    () => datasets.find((dataset) => dataset.datasetId === selectedDatasetId),
    [datasets, selectedDatasetId]
  );

  const loadDatasets = async () => {
    if (!backendOnline) {
      setErrorMessage(backendRequiredMessage);
      setDatasets([]);
      setPreview(null);
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      const nextDatasets = await getHistoricalDatasets();
      setDatasets(nextDatasets);
      if (!selectedDatasetId && nextDatasets[0]) {
        setSelectedDatasetId(nextDatasets[0].datasetId);
      }
      await onAuditRefresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : backendRequiredMessage);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadDatasets();
  }, [backendOnline]);

  useEffect(() => {
    if (!backendOnline || !selectedDatasetId) {
      setPreview(null);
      return;
    }

    getHistoricalDataset(selectedDatasetId)
      .then((datasetPreview) => {
        setPreview(datasetPreview);
        return onAuditRefresh();
      })
      .catch((error) => {
        setPreview(null);
        setErrorMessage(error instanceof Error ? error.message : 'Dataset preview failed.');
      });
  }, [backendOnline, selectedDatasetId]);

  const handleLoadCsvTemplate = async () => {
    if (!backendOnline) {
      setErrorMessage(backendRequiredMessage);
      return;
    }

    try {
      setCsvTemplate(await getCsvTemplate());
      setErrorMessage('');
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'CSV template request failed.');
    }
  };

  const handleImportJson = async () => {
    if (!backendOnline) {
      setErrorMessage(backendRequiredMessage);
      return;
    }

    setIsImporting(true);
    setErrorMessage('');
    setStatusMessage('');

    try {
      const parsed = JSON.parse(jsonText) as { symbol?: string; timeframe?: string; candles?: unknown[] };
      const result = await importHistoricalJson({
        symbol: parsed.symbol ?? 'BTC/PHP',
        timeframe: parsed.timeframe ?? '15m',
        candles: parsed.candles ?? []
      });

      setStatusMessage(
        `Imported ${result.candleCount} candles from ${result.firstTimestamp} to ${result.lastTimestamp}.`
      );
      setSelectedDatasetId(result.datasetId);
      await loadDatasets();
      await onAuditRefresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Historical JSON import failed.');
      await onAuditRefresh().catch(() => undefined);
    } finally {
      setIsImporting(false);
    }
  };

  const handleDeleteDataset = async () => {
    if (!backendOnline || !selectedDatasetId) return;

    try {
      await deleteHistoricalDataset(selectedDatasetId);
      setStatusMessage(`Deleted dataset ${selectedDatasetId}.`);
      setSelectedDatasetId('');
      setPreview(null);
      await loadDatasets();
      await onAuditRefresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Dataset delete failed.');
    }
  };

  const handleLoadPreview = async () => {
    if (!backendOnline || !selectedDatasetId) return;

    try {
      setPreview(await getHistoricalDataset(selectedDatasetId));
      await onAuditRefresh();
    } catch (error) {
      setPreview(null);
      setErrorMessage(error instanceof Error ? error.message : 'Dataset preview failed.');
    }
  };

  const handleRunBacktest = async () => {
    if (!backendOnline) {
      setErrorMessage(backendRequiredMessage);
      return;
    }
    if (!selectedDataset) {
      setErrorMessage('Select an imported dataset before running a dataset backtest.');
      return;
    }

    setIsBacktesting(true);
    setErrorMessage('');

    try {
      const result = await runBacktest({
        symbol: selectedDataset.symbol,
        timeframe: selectedDataset.timeframe,
        period: '30D',
        datasetId: selectedDataset.datasetId
      });
      onBacktestComplete(result);
      setStatusMessage(`Backtest completed using ${selectedDataset.datasetId}.`);
      await onAuditRefresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Dataset backtest failed.');
    } finally {
      setIsBacktesting(false);
    }
  };

  const tableRows = preview ? [...preview.preview.first, ...preview.preview.last] : [];

  return (
    <Card>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="section-kicker">Historical Data Import</p>
          <h2 className="section-title">Backtest Dataset Manager</h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-engine-muted">
            Historical data is used for backtesting only. It does not place trades, does not connect
            to an exchange, and does not manage funds.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant={backendOnline ? 'success' : 'warning'}>
            {backendOnline ? 'Backend import ready' : 'Backend required'}
          </Badge>
          <Badge variant="info">{datasets.length} datasets</Badge>
        </div>
      </div>

      {!backendOnline ? (
        <div className="mt-5 rounded-lg border border-amber-400/25 bg-amber-400/10 p-4 text-sm font-semibold leading-6 text-amber-100">
          {backendRequiredMessage}
        </div>
      ) : null}

      <div className="mt-6 grid gap-5 xl:grid-cols-[1fr_0.95fr]">
        <div className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold text-slate-50">JSON Import</h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setJsonText(buildSampleJson())}
                className="focus-ring inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
              >
                <Database size={14} /> Sample JSON
              </button>
              <button
                type="button"
                onClick={handleImportJson}
                disabled={!backendOnline || isImporting || !jsonText.trim()}
                className="focus-ring inline-flex items-center gap-2 rounded-md border border-green-400/30 bg-green-400/10 px-3 py-2 text-xs font-semibold text-green-200 transition hover:bg-green-400/15 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {isImporting ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                Import JSON
              </button>
            </div>
          </div>
          <textarea
            value={jsonText}
            onChange={(event) => setJsonText(event.target.value)}
            spellCheck={false}
            className="mt-4 min-h-[300px] w-full resize-y rounded-lg border border-white/10 bg-black/30 p-4 font-mono text-xs leading-5 text-slate-100 outline-none transition placeholder:text-engine-muted focus:border-sky-400/50"
            placeholder='{"symbol":"BTC/PHP","timeframe":"15m","candles":[...]}'
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleLoadCsvTemplate}
              disabled={!backendOnline}
              className="focus-ring inline-flex items-center gap-2 rounded-md border border-sky-400/30 bg-sky-400/10 px-3 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-400/15 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <FileText size={14} /> CSV Template Helper
            </button>
            <button
              type="button"
              onClick={loadDatasets}
              disabled={!backendOnline || isLoading}
              className="focus-ring inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isLoading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCcw size={14} />}
              Refresh Datasets
            </button>
          </div>
          {csvTemplate ? (
            <pre className="mt-3 overflow-x-auto rounded-lg border border-white/10 bg-black/30 p-3 text-xs text-slate-300">
              {csvTemplate}
            </pre>
          ) : null}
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
            <h3 className="font-semibold text-slate-50">Dataset Status</h3>
            <Badge variant={selectedDataset ? 'success' : 'neutral'}>
              {selectedDataset ? selectedDataset.status : 'No dataset selected'}
            </Badge>
          </div>

          <div className="mt-4 grid gap-3">
            {datasets.length > 0 ? (
              datasets.map((dataset) => (
                <button
                  key={dataset.datasetId}
                  type="button"
                  onClick={() => setSelectedDatasetId(dataset.datasetId)}
                  className={`focus-ring rounded-lg border p-4 text-left transition ${
                    selectedDatasetId === dataset.datasetId
                      ? 'border-sky-400/50 bg-sky-400/10'
                      : 'border-white/10 bg-black/20 hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs text-slate-200">{dataset.datasetId}</span>
                    <span className="text-xs text-engine-muted">{formatTimestamp(dataset.importedAt)}</span>
                  </div>
                  <div className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
                    <span className="text-slate-200">{dataset.symbol}</span>
                    <span className="text-slate-200">{dataset.timeframe}</span>
                    <span className="text-slate-200">{dataset.candleCount} candles</span>
                  </div>
                </button>
              ))
            ) : (
              <div className="rounded-lg border border-white/10 bg-black/20 p-4 text-sm text-engine-muted">
                No imported datasets in memory.
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleLoadPreview}
              disabled={!backendOnline || !selectedDatasetId}
              className="focus-ring inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Eye size={14} /> Load Preview
            </button>
            <button
              type="button"
              onClick={handleDeleteDataset}
              disabled={!backendOnline || !selectedDatasetId}
              className="focus-ring inline-flex items-center gap-2 rounded-md border border-red-400/30 bg-red-400/10 px-3 py-2 text-xs font-semibold text-red-200 transition hover:bg-red-400/15 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Trash2 size={14} /> Delete Dataset
            </button>
            <button
              type="button"
              onClick={handleRunBacktest}
              disabled={!backendOnline || !selectedDataset || isBacktesting}
              className="focus-ring inline-flex items-center gap-2 rounded-md border border-green-400/30 bg-green-400/10 px-3 py-2 text-xs font-semibold text-green-200 transition hover:bg-green-400/15 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isBacktesting ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
              Run Backtest with Selected Dataset
            </button>
          </div>
        </div>
      </div>

      {preview ? (
        <div className="mt-5 overflow-x-auto rounded-lg border border-white/10 bg-engine-card/70 p-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold text-slate-50">Selected Dataset Preview</h3>
            <span className="font-mono text-xs text-engine-muted">{preview.datasetId}</span>
          </div>
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-white/10 text-xs uppercase tracking-[0.16em] text-engine-muted">
              <tr>
                <th className="py-3 pr-4">Timestamp</th>
                <th className="px-4 py-3">Open</th>
                <th className="px-4 py-3">High</th>
                <th className="px-4 py-3">Low</th>
                <th className="px-4 py-3">Close</th>
                <th className="py-3 pl-4">Volume</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {tableRows.map((candle, index) => (
                <tr key={`${candle.timestamp}-${index}`} className="transition hover:bg-white/[0.04]">
                  <td className="py-3 pr-4 font-mono text-xs text-slate-300">{candle.timestamp}</td>
                  <td className="px-4 py-3 text-slate-200">{candle.open.toLocaleString('en-US')}</td>
                  <td className="px-4 py-3 text-slate-200">{candle.high.toLocaleString('en-US')}</td>
                  <td className="px-4 py-3 text-slate-200">{candle.low.toLocaleString('en-US')}</td>
                  <td className="px-4 py-3 text-slate-200">{candle.close.toLocaleString('en-US')}</td>
                  <td className="py-3 pl-4 text-slate-200">{candle.volume}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </Card>
  );
}

import { BarChart3, GitCompare, Loader2, RefreshCcw, Trophy } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import Card from './Card';
import Badge from './Badge';
import {
  compareAllStrategies,
  compareStrategies,
  getHistoricalDatasets,
  getStrategies
} from '../services/engineApiService';
import type {
  HistoricalDataset,
  StrategyComparisonResult,
  StrategyDefinition,
  StrategyMetricSummary,
  StrategyVersion
} from '../types/engine';

type StrategyComparisonPanelProps = {
  connectionMode: 'BACKEND_API' | 'FRONTEND_MOCK';
  apiStatus: 'ONLINE' | 'OFFLINE' | 'CHECKING';
  onAuditRefresh: () => Promise<void>;
};

const backendRequiredMessage =
  'Strategy comparison requires the local backend API. Frontend mock fallback cannot run registered strategy versions.';

const fallbackStrategies: StrategyDefinition[] = [
  {
    strategyId: 'v1.0',
    strategyName: 'V1.0 Baseline',
    version: '1.0',
    description: 'Baseline rule-based simulation strategy using existing signal rules.'
  },
  {
    strategyId: 'v1.1',
    strategyName: 'V1.1 Confidence Weighted',
    version: '1.1',
    description: 'Weighted scoring from RSI, EMA, MACD, volume, and support/resistance.'
  },
  {
    strategyId: 'v1.2',
    strategyName: 'V1.2 Risk Filtered',
    version: '1.2',
    description: 'Adds stricter confidence and volatility filters.'
  },
  {
    strategyId: 'v1.3',
    strategyName: 'V1.3 Stop-Loss / Take-Profit',
    version: '1.3',
    description: 'Adds simulated stop-loss and take-profit exit tracking.'
  }
];

function MetricCard({ title, metric }: { title: string; metric?: StrategyMetricSummary }) {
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
            <span>PF {metric.profitFactor}</span>
          </div>
        </>
      ) : (
        <p className="mt-3 text-sm text-engine-muted">No comparison result yet.</p>
      )}
    </div>
  );
}

export default function StrategyComparisonPanel({
  connectionMode,
  apiStatus,
  onAuditRefresh
}: StrategyComparisonPanelProps) {
  const [strategies, setStrategies] = useState<StrategyDefinition[]>(fallbackStrategies);
  const [selectedStrategyIds, setSelectedStrategyIds] = useState<StrategyVersion[]>(
    fallbackStrategies.map((strategy) => strategy.strategyId)
  );
  const [datasets, setDatasets] = useState<HistoricalDataset[]>([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState('');
  const [comparison, setComparison] = useState<StrategyComparisonResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isComparing, setIsComparing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const backendOnline = connectionMode === 'BACKEND_API' && apiStatus === 'ONLINE';
  const selectedDataset = useMemo(
    () => datasets.find((dataset) => dataset.datasetId === selectedDatasetId),
    [datasets, selectedDatasetId]
  );

  const loadStrategyContext = async () => {
    if (!backendOnline) {
      setErrorMessage(backendRequiredMessage);
      setDatasets([]);
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      const [nextStrategies, nextDatasets] = await Promise.all([getStrategies(), getHistoricalDatasets()]);
      setStrategies(nextStrategies);
      setDatasets(nextDatasets);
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
    void loadStrategyContext();
  }, [backendOnline]);

  const toggleStrategy = (strategyId: StrategyVersion) => {
    setSelectedStrategyIds((current) =>
      current.includes(strategyId)
        ? current.filter((id) => id !== strategyId)
        : [...current, strategyId]
    );
  };

  const comparisonPayload = {
    symbol: selectedDataset?.symbol ?? 'BTC/PHP',
    timeframe: selectedDataset?.timeframe ?? '15m',
    period: '30D',
    datasetId: selectedDataset?.datasetId
  };

  const handleCompareSelected = async () => {
    if (!backendOnline) {
      setErrorMessage(backendRequiredMessage);
      return;
    }
    if (selectedStrategyIds.length === 0) {
      setErrorMessage('Select at least one strategy version before comparing.');
      return;
    }

    setIsComparing(true);
    setErrorMessage('');

    try {
      const result = await compareStrategies({
        ...comparisonPayload,
        strategyIds: selectedStrategyIds
      });
      setComparison(result);
      await onAuditRefresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Strategy comparison failed.');
      await onAuditRefresh().catch(() => undefined);
    } finally {
      setIsComparing(false);
    }
  };

  const handleCompareAll = async () => {
    if (!backendOnline) {
      setErrorMessage(backendRequiredMessage);
      return;
    }

    setIsComparing(true);
    setErrorMessage('');

    try {
      const result = await compareAllStrategies(comparisonPayload);
      setComparison(result);
      setSelectedStrategyIds(strategies.map((strategy) => strategy.strategyId));
      await onAuditRefresh();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Strategy comparison failed.');
      await onAuditRefresh().catch(() => undefined);
    } finally {
      setIsComparing(false);
    }
  };

  const chartData =
    comparison?.ranking.map((result) => ({
      name: result.version,
      score: result.score,
      winRate: result.winRate,
      profitFactor: result.profitFactor * 20,
      maxDrawdown: Math.abs(result.maxDrawdown),
      totalSignals: result.totalSignals
    })) ?? [];

  return (
    <Card>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="section-kicker">Strategy Versioning</p>
          <h2 className="section-title">Backtest Comparison</h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-engine-muted">
            Strategy comparison is for simulation/backtesting only. It does not recommend or execute
            real trades.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant={backendOnline ? 'success' : 'warning'}>
            {backendOnline ? 'Strategy API ready' : 'Backend required'}
          </Badge>
          <Badge variant="info">
            {selectedDataset ? `Dataset ${selectedDataset.datasetId}` : 'Mock candle fallback'}
          </Badge>
        </div>
      </div>

      {!backendOnline ? (
        <div className="mt-5 rounded-lg border border-amber-400/25 bg-amber-400/10 p-4 text-sm font-semibold leading-6 text-amber-100">
          {backendRequiredMessage}
        </div>
      ) : null}

      <div className="mt-6 grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold text-slate-50">Strategy Versions</h3>
            <button
              type="button"
              onClick={loadStrategyContext}
              disabled={!backendOnline || isLoading}
              className="focus-ring inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isLoading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCcw size={14} />}
              Refresh
            </button>
          </div>

          <div className="mt-4 grid gap-3">
            {strategies.map((strategy) => {
              const selected = selectedStrategyIds.includes(strategy.strategyId);
              return (
                <button
                  key={strategy.strategyId}
                  type="button"
                  onClick={() => toggleStrategy(strategy.strategyId)}
                  className={`focus-ring rounded-lg border p-4 text-left transition ${
                    selected
                      ? 'border-sky-400/50 bg-sky-400/10'
                      : 'border-white/10 bg-black/20 hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-50">{strategy.strategyName}</span>
                    <Badge variant={selected ? 'success' : 'neutral'}>{selected ? 'Selected' : 'Available'}</Badge>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-engine-muted">{strategy.description}</p>
                </button>
              );
            })}
          </div>

          <div className="mt-4 rounded-lg border border-white/10 bg-black/20 p-4">
            <p className="text-xs uppercase tracking-[0.16em] text-engine-muted">Selected Dataset Indicator</p>
            <p className="mt-2 font-mono text-sm text-slate-200">
              {selectedDataset ? selectedDataset.datasetId : 'No dataset selected. Backend mock candles will be used.'}
            </p>
            <select
              value={selectedDatasetId}
              onChange={(event) => setSelectedDatasetId(event.target.value)}
              disabled={!backendOnline}
              className="mt-3 w-full rounded-md border border-white/10 bg-black/30 px-3 py-2 text-sm text-slate-100 outline-none focus:border-sky-400/50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <option value="">Mock candle fallback</option>
              {datasets.map((dataset) => (
                <option key={dataset.datasetId} value={dataset.datasetId}>
                  {dataset.datasetId} | {dataset.symbol} | {dataset.timeframe}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCompareSelected}
              disabled={!backendOnline || isComparing || selectedStrategyIds.length === 0}
              className="focus-ring inline-flex items-center gap-2 rounded-md border border-green-400/30 bg-green-400/10 px-3 py-2 text-xs font-semibold text-green-200 transition hover:bg-green-400/15 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isComparing ? <Loader2 size={14} className="animate-spin" /> : <GitCompare size={14} />}
              Compare Selected Strategies
            </button>
            <button
              type="button"
              onClick={handleCompareAll}
              disabled={!backendOnline || isComparing}
              className="focus-ring inline-flex items-center gap-2 rounded-md border border-sky-400/30 bg-sky-400/10 px-3 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-400/15 disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isComparing ? <Loader2 size={14} className="animate-spin" /> : <BarChart3 size={14} />}
              Compare All Strategies
            </button>
          </div>

          {errorMessage ? (
            <div className="mt-3 rounded-lg border border-red-400/25 bg-red-400/10 p-3 text-sm text-red-100">
              {errorMessage}
            </div>
          ) : null}
        </div>

        <div className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold text-slate-50">Ranking Table</h3>
            <Badge variant="info">Score 0-100</Badge>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-white/10 text-xs uppercase tracking-[0.16em] text-engine-muted">
                <tr>
                  <th className="py-3 pr-4">Rank</th>
                  <th className="px-4 py-3">Strategy</th>
                  <th className="px-4 py-3">Win</th>
                  <th className="px-4 py-3">PF</th>
                  <th className="px-4 py-3">Drawdown</th>
                  <th className="px-4 py-3">Signals</th>
                  <th className="px-4 py-3">Net P/L</th>
                  <th className="py-3 pl-4">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {comparison?.ranking.map((result) => (
                  <tr key={result.strategyId} className="transition hover:bg-white/[0.04]">
                    <td className="py-4 pr-4 text-slate-200">#{result.ranking}</td>
                    <td className="px-4 py-4 text-slate-200">{result.strategyName}</td>
                    <td className="px-4 py-4 text-slate-200">{result.winRate}%</td>
                    <td className="px-4 py-4 text-slate-200">{result.profitFactor}</td>
                    <td className="px-4 py-4 text-slate-200">{result.maxDrawdown}%</td>
                    <td className="px-4 py-4 text-slate-200">{result.totalSignals}</td>
                    <td className="px-4 py-4 text-slate-200">{result.netProfitLoss}%</td>
                    <td className="py-4 pl-4 font-semibold text-slate-50">{result.score}</td>
                  </tr>
                )) ?? (
                  <tr>
                    <td colSpan={8} className="py-6 text-center text-sm text-engine-muted">
                      Run a strategy comparison to populate rankings.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <MetricCard title="Best Strategy" metric={comparison?.bestStrategy} />
            <MetricCard title="Worst Strategy" metric={comparison?.worstStrategy} />
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[0.7fr_1.3fr]">
        <div className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
          <div className="mb-3 flex items-center gap-2">
            <Trophy size={16} className="text-amber-300" />
            <h3 className="font-semibold text-slate-50">Score Explanation</h3>
          </div>
          <p className="text-sm leading-6 text-engine-muted">
            Score is capped from 0 to 100. Win rate contributes 30%, profit factor 25%,
            max drawdown 25%, and signal consistency 20%.
          </p>
        </div>
        <div className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
          <h3 className="font-semibold text-slate-50">Strategy Metric Comparison Chart</h3>
          <div className="mt-4 h-72">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      background: '#0b111c',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: 8,
                      color: '#e2e8f0'
                    }}
                  />
                  <Bar dataKey="score" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="winRate" fill="#22c55e" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="totalSignals" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-lg border border-white/10 bg-black/20 text-sm text-engine-muted">
                No comparison chart data yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}

import { AlertTriangle, Cloud, Database, RefreshCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  getCollectedCandles,
  getCollectorStatus,
  getLatestMarketData,
  type PublicCollectedCandles,
  type PublicLatestMarketData,
  type PublicCollectorStatus
} from '../services/publicMarketDataService';
import Badge from './Badge';
import Card from './Card';

type Props = {
  onCandlesLoaded?: (candles: PublicCollectedCandles) => void;
};

function formatPhp(price?: number) {
  if (!price) return 'Not collected';
  return `PHP ${price.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}

function formatTime(timestamp?: string | null) {
  if (!timestamp) return 'Not collected';
  return new Date(timestamp).toLocaleString();
}

export default function OnlineCollectedDataPanel({ onCandlesLoaded }: Props) {
  const [latest, setLatest] = useState<PublicLatestMarketData | null>(null);
  const [candles, setCandles] = useState<PublicCollectedCandles | null>(null);
  const [status, setStatus] = useState<PublicCollectorStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [warning, setWarning] = useState('');

  const refresh = async () => {
    setLoading(true);
    setWarning('');

    try {
      const [nextLatest, nextCandles, nextStatus] = await Promise.all([
        getLatestMarketData(),
        getCollectedCandles(),
        getCollectorStatus()
      ]);
      setLatest(nextLatest);
      setCandles(nextCandles);
      setStatus(nextStatus);
      onCandlesLoaded?.(nextCandles);
    } catch {
      setWarning(
        'Collected market data is not available yet. Run the GitHub Actions collector manually or wait for the scheduled workflow.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  return (
    <Card>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="section-kicker">GitHub Collected Data</p>
          <h2 className="section-title">Online Read-Only Data Panel</h2>
        </div>
        <Badge variant={status?.status === 'SUCCESS' ? 'success' : status?.fallbackUsed ? 'warning' : 'info'}>
          {status?.status ?? (loading ? 'Loading' : 'Unavailable')}
        </Badge>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-engine-muted">Dashboard Status</p>
          <p className="mt-2 flex items-center gap-2 font-semibold text-slate-50">
            <Cloud size={16} className="text-sky-300" />
            {warning ? 'Offline / Pending' : 'Static JSON Ready'}
          </p>
        </div>
        <div className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-engine-muted">Latest Price</p>
          <p className="mt-2 font-semibold text-slate-50">{formatPhp(latest?.price)}</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-engine-muted">Data Source</p>
          <p className="mt-2 font-semibold text-slate-50">{latest?.source ?? 'Unavailable'}</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-engine-muted">Last Collected</p>
          <p className="mt-2 font-semibold text-slate-50">{formatTime(status?.lastRun ?? latest?.lastUpdated)}</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-engine-muted">Collector Status</p>
          <p className="mt-2 font-semibold text-slate-50">{status?.status ?? 'Unavailable'}</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-engine-muted">Fallback Used</p>
          <p className="mt-2 font-semibold text-slate-50">{status?.fallbackUsed ? 'Yes' : 'No'}</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-engine-muted">Candle Count</p>
          <p className="mt-2 flex items-center gap-2 font-semibold text-slate-50">
            <Database size={16} className="text-sky-300" />
            {candles?.candles.length ?? 0}
          </p>
        </div>
        <div className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-engine-muted">Pair</p>
          <p className="mt-2 font-semibold text-slate-50">{latest?.symbol ?? 'BTC/PHP'}</p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="focus-ring inline-flex items-center gap-2 rounded-md border border-sky-400/30 bg-sky-400/10 px-4 py-2 text-sm font-semibold text-sky-200 transition hover:bg-sky-400/15 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <RefreshCcw size={16} className={loading ? 'animate-spin' : ''} /> Refresh Displayed Data
        </button>
      </div>

      {warning ? (
        <div className="mt-4 rounded-lg border border-amber-400/25 bg-amber-400/10 p-4 text-sm font-semibold leading-6 text-amber-100">
          {warning}
        </div>
      ) : null}

      <div className="mt-4 flex gap-3 rounded-lg border border-amber-400/25 bg-amber-400/10 p-4 text-sm leading-6 text-amber-100">
        <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-300" />
        <p>
          This is read-only collected market data for simulation and study only. It does not place trades,
          does not connect to account APIs, and does not manage funds.
        </p>
      </div>
    </Card>
  );
}

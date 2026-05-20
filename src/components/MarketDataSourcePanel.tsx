import { Database, RefreshCcw, ShieldCheck, Wifi, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  getMarketDataCache,
  getMarketDataStatus,
  syncMarketData,
  updateMarketDataMode
} from '../services/engineApiService';
import type { MarketDataCacheSummary, MarketDataMode, MarketDataStatus } from '../types/engine';
import Badge, { type BadgeVariant } from './Badge';
import Card from './Card';

type Props = {
  connectionMode: 'BACKEND_API' | 'FRONTEND_MOCK';
  apiStatus: 'ONLINE' | 'OFFLINE' | 'CHECKING';
  onAuditRefresh: () => Promise<void>;
};

const fallbackStatus: MarketDataStatus = {
  mode: 'MOCK_ONLY',
  onlineEnabled: false,
  provider: 'MOCK',
  cacheStatus: 'EMPTY',
  simulationOnly: true
};

const fallbackCache: MarketDataCacheSummary = {
  entries: [],
  entryCount: 0,
  cacheStatus: 'EMPTY'
};

function modeVariant(mode: MarketDataMode): BadgeVariant {
  if (mode === 'ONLINE_READ_ONLY') return 'info';
  if (mode === 'OFFLINE_CACHE') return 'warning';
  return 'neutral';
}

function formatTime(timestamp?: string) {
  if (!timestamp) return 'Never';
  return new Date(timestamp).toLocaleString();
}

export default function MarketDataSourcePanel({ connectionMode, apiStatus, onAuditRefresh }: Props) {
  const [status, setStatus] = useState<MarketDataStatus>(fallbackStatus);
  const [cache, setCache] = useState<MarketDataCacheSummary>(fallbackCache);
  const [warning, setWarning] = useState('');
  const [busy, setBusy] = useState(false);

  const backendReady = connectionMode === 'BACKEND_API' && apiStatus === 'ONLINE';

  const refresh = async () => {
    if (!backendReady) {
      setStatus(fallbackStatus);
      setCache(fallbackCache);
      return;
    }

    const [nextStatus, nextCache] = await Promise.all([getMarketDataStatus(), getMarketDataCache()]);
    setStatus(nextStatus);
    setCache(nextCache);
    setWarning(nextStatus.fallbackReason ?? '');
  };

  useEffect(() => {
    refresh().catch((error) => setWarning(error instanceof Error ? error.message : 'Market data status failed.'));
  }, [backendReady]);

  const changeMode = async (mode: MarketDataMode) => {
    setBusy(true);
    setWarning('');
    try {
      const nextStatus = await updateMarketDataMode(mode);
      setStatus(nextStatus);
      await refresh();
      await onAuditRefresh();
    } catch (error) {
      setWarning(error instanceof Error ? error.message : 'Market data mode update failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSync = async () => {
    setBusy(true);
    setWarning('');
    try {
      const result = await syncMarketData({ symbol: 'BTC/PHP', timeframe: '15m', limit: 100 });
      setCache(result.cache);
      setWarning(result.warnings.join(' '));
      await refresh();
      await onAuditRefresh();
    } catch (error) {
      setWarning(error instanceof Error ? error.message : 'Online market data sync failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="section-kicker">Read-Only Market Data</p>
          <h2 className="section-title">Market Data Source</h2>
        </div>
        <Badge variant={modeVariant(status.mode)}>Mode: {status.mode}</Badge>
      </div>

      <div className="mt-5 rounded-lg border border-sky-400/25 bg-sky-400/10 p-4 text-sm font-semibold leading-6 text-sky-100">
        Online market data is read-only and is used for analysis and simulation only. It does not place trades, does not connect to account APIs, and does not manage funds.
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-engine-muted">Provider</p>
          <p className="mt-2 font-semibold text-slate-50">{status.provider}</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-engine-muted">Online</p>
          <p className="mt-2 flex items-center gap-2 font-semibold text-slate-50">
            {status.onlineEnabled ? <Wifi size={16} className="text-green-300" /> : <WifiOff size={16} className="text-amber-300" />}
            {status.onlineEnabled ? 'Enabled' : 'Disabled'}
          </p>
        </div>
        <div className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-engine-muted">Last Fetch</p>
          <p className="mt-2 font-semibold text-slate-50">{formatTime(status.lastFetchedAt ?? cache.lastFetchedAt)}</p>
        </div>
        <div className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
          <p className="text-xs uppercase tracking-[0.16em] text-engine-muted">Cache</p>
          <p className="mt-2 flex items-center gap-2 font-semibold text-slate-50">
            <Database size={16} className="text-sky-300" />
            {cache.cacheStatus} ({cache.entryCount})
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleSync}
          disabled={!backendReady || busy}
          className="focus-ring inline-flex items-center gap-2 rounded-md border border-sky-400/30 bg-sky-400/10 px-4 py-2 text-sm font-semibold text-sky-200 transition hover:bg-sky-400/15 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <RefreshCcw size={16} className={busy ? 'animate-spin' : ''} /> Sync Online Data
        </button>
        <button
          type="button"
          onClick={() => changeMode('MOCK_ONLY')}
          disabled={!backendReady || busy}
          className="focus-ring inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ShieldCheck size={16} /> Use Mock Data
        </button>
        <button
          type="button"
          onClick={() => changeMode('ONLINE_READ_ONLY')}
          disabled={!backendReady || busy}
          className="focus-ring inline-flex items-center gap-2 rounded-md border border-sky-400/30 bg-sky-400/10 px-4 py-2 text-sm font-semibold text-sky-200 transition hover:bg-sky-400/15 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Wifi size={16} /> Use Online Read-Only Data
        </button>
        <button
          type="button"
          onClick={() => changeMode('OFFLINE_CACHE')}
          disabled={!backendReady || busy}
          className="focus-ring inline-flex items-center gap-2 rounded-md border border-amber-400/30 bg-amber-400/10 px-4 py-2 text-sm font-semibold text-amber-200 transition hover:bg-amber-400/15 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Database size={16} /> Use Offline Cache
        </button>
      </div>

      {warning ? (
        <div className="mt-4 flex items-start justify-between gap-3 rounded-lg border border-amber-400/25 bg-amber-400/10 p-4 text-sm text-amber-100">
          <span>{warning}</span>
          <button type="button" onClick={() => setWarning('')} className="font-semibold text-amber-50">
            Clear
          </button>
        </div>
      ) : null}
    </Card>
  );
}

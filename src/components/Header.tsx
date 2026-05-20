import { useEffect, useState } from 'react';
import { Activity, Clock3, ShieldCheck, Zap } from 'lucide-react';
import Badge from './Badge';

function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  }).format(date);
}

export default function Header() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => window.clearInterval(interval);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-engine-bg/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <a href="#cover" className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-sky-400/25 bg-sky-400/10 text-sky-300">
            <Zap size={20} />
          </span>
          <span>
            <span className="block text-sm font-semibold uppercase tracking-[0.22em] text-slate-100">
              App Trading Engine
            </span>
            <span className="block text-xs text-engine-muted">Engine Only · Simulation First</span>
          </span>
        </a>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-xs font-semibold text-slate-300">
            <Clock3 size={13} className="mr-1 text-sky-300" />
            {formatDateTime(now)}
          </span>
          <Badge variant="warning">Simulation Only</Badge>
          <Badge variant="danger">No Real Money Trading</Badge>
          <Badge variant="success">
            <Activity size={13} className="mr-1" /> Running
          </Badge>
          <Badge variant="info">
            <ShieldCheck size={13} className="mr-1" /> Mock Data
          </Badge>
        </div>
      </div>
    </header>
  );
}

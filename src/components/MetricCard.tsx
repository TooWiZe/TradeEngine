import type { ReactNode } from 'react';

type MetricCardProps = {
  label: string;
  value: string;
  detail?: string;
  icon?: ReactNode;
  tone?: 'green' | 'red' | 'amber' | 'blue' | 'slate';
};

const toneStyles = {
  green: 'text-green-300 bg-green-400/10 border-green-400/20',
  red: 'text-red-300 bg-red-400/10 border-red-400/20',
  amber: 'text-amber-300 bg-amber-400/10 border-amber-400/20',
  blue: 'text-sky-300 bg-sky-400/10 border-sky-400/20',
  slate: 'text-slate-200 bg-slate-500/10 border-slate-500/20'
};

export default function MetricCard({
  label,
  value,
  detail,
  icon,
  tone = 'slate'
}: MetricCardProps) {
  return (
    <div className="rounded-lg border border-white/10 bg-engine-card/80 p-4 transition duration-300 hover:-translate-y-0.5 hover:border-white/20">
      <div className="mb-3 flex items-start justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-engine-muted">{label}</p>
        {icon ? (
          <span className={`rounded-md border p-2 ${toneStyles[tone]}`}>{icon}</span>
        ) : null}
      </div>
      <p className="text-xl font-semibold text-slate-50">{value}</p>
      {detail ? <p className="mt-2 text-sm text-engine-muted">{detail}</p> : null}
    </div>
  );
}

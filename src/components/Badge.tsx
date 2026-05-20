import type { ReactNode } from 'react';

export type BadgeVariant =
  | 'success'
  | 'danger'
  | 'warning'
  | 'info'
  | 'neutral'
  | 'buy'
  | 'sell'
  | 'wait'
  | 'avoid';

type BadgeProps = {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
};

const badgeStyles: Record<BadgeVariant, string> = {
  success: 'border-green-400/30 bg-green-400/10 text-green-300',
  danger: 'border-red-400/30 bg-red-400/10 text-red-300',
  warning: 'border-amber-400/30 bg-amber-400/10 text-amber-300',
  info: 'border-sky-400/30 bg-sky-400/10 text-sky-300',
  neutral: 'border-slate-500/30 bg-slate-500/10 text-slate-300',
  buy: 'border-green-400/40 bg-green-400/15 text-green-300',
  sell: 'border-red-400/40 bg-red-400/15 text-red-300',
  wait: 'border-amber-400/40 bg-amber-400/15 text-amber-300',
  avoid: 'border-slate-400/30 bg-slate-400/10 text-slate-300'
};

export default function Badge({ children, variant = 'neutral', className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.12em] ${badgeStyles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

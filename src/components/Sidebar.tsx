import {
  Activity,
  BarChart3,
  ClipboardList,
  FileCheck2,
  Gauge,
  LayoutDashboard,
  LineChart,
  Lock,
  Settings,
  ShieldAlert,
  SquareCheckBig,
  TestTube2
} from 'lucide-react';

const navItems = [
  { label: 'Dashboard', href: '#dashboard', icon: LayoutDashboard },
  { label: 'Market Data', href: '#market-data', icon: LineChart },
  { label: 'Signal Analysis', href: '#signals', icon: Activity },
  { label: 'Risk Management', href: '#risk', icon: ShieldAlert },
  { label: 'Simulation', href: '#simulation', icon: TestTube2 },
  { label: 'Backtesting', href: '#backtesting', icon: BarChart3 },
  { label: 'Evaluation', href: '#evaluation-runner', icon: FileCheck2 },
  { label: 'Study Mode', href: '#study-mode', icon: SquareCheckBig },
  { label: 'Audit Log', href: '#audit', icon: ClipboardList },
  { label: 'Configuration', href: '#design-system', icon: Settings },
  { label: 'Safety', href: '#safety', icon: Lock },
  { label: 'Performance', href: '#features', icon: Gauge }
];

export default function Sidebar() {
  return (
    <aside className="rounded-lg border border-white/10 bg-[#070d16] p-3">
      <div className="mb-4 px-2">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-engine-muted">
          Engine Console
        </p>
      </div>
      <nav className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <a
              key={item.label}
              href={item.href}
              className="focus-ring flex items-center gap-3 rounded-md px-3 py-2 text-sm text-slate-300 transition hover:bg-white/[0.08] hover:text-slate-50"
            >
              <Icon size={16} className="text-engine-blue" />
              {item.label}
            </a>
          );
        })}
      </nav>
    </aside>
  );
}

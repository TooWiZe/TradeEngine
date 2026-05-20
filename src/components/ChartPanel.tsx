import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import Card from './Card';

type ChartPanelProps = {
  title: string;
  subtitle: string;
  data: Record<string, string | number>[];
  dataKey: string;
  xKey: string;
  variant?: 'price' | 'performance';
};

const currencyFormatter = (value: number) =>
  value >= 100000 ? `PHP ${(value / 1000000).toFixed(2)}M` : value.toLocaleString();

export default function ChartPanel({
  title,
  subtitle,
  data,
  dataKey,
  xKey,
  variant = 'price'
}: ChartPanelProps) {
  const isPerformance = variant === 'performance';

  return (
    <Card className="min-h-[340px]">
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-50">{title}</h3>
          <p className="text-sm text-engine-muted">{subtitle}</p>
        </div>
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-engine-blue">
          Recharts
        </span>
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          {isPerformance ? (
            <AreaChart data={data} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="equityFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22c55e" stopOpacity={0.34} />
                  <stop offset="100%" stopColor="#22c55e" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#1f2a3d" strokeDasharray="3 3" />
              <XAxis dataKey={xKey} stroke="#8ea0b8" fontSize={12} tickLine={false} />
              <YAxis stroke="#8ea0b8" fontSize={12} tickLine={false} tickFormatter={currencyFormatter} />
              <Tooltip
                contentStyle={{ background: '#0b111c', border: '1px solid #1f2a3d', borderRadius: 8 }}
                labelStyle={{ color: '#e5eefb' }}
              />
              <Area type="monotone" dataKey={dataKey} stroke="#22c55e" fill="url(#equityFill)" strokeWidth={2} />
            </AreaChart>
          ) : (
            <LineChart data={data} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#1f2a3d" strokeDasharray="3 3" />
              <XAxis dataKey={xKey} stroke="#8ea0b8" fontSize={12} tickLine={false} />
              <YAxis stroke="#8ea0b8" fontSize={12} tickLine={false} tickFormatter={currencyFormatter} />
              <Tooltip
                contentStyle={{ background: '#0b111c', border: '1px solid #1f2a3d', borderRadius: 8 }}
                labelStyle={{ color: '#e5eefb' }}
              />
              <Line
                type="monotone"
                dataKey={dataKey}
                stroke="#38bdf8"
                strokeWidth={2}
                dot={{ r: 3, fill: '#38bdf8' }}
                activeDot={{ r: 6, fill: '#22c55e' }}
              />
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </Card>
  );
}

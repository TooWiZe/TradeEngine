import Card from './Card';
import Badge from './Badge';
import { auditLogs as defaultAuditLogs } from '../data/mockAuditLogs';
import type { AuditLog } from '../types/engine';

const statusVariant = {
  approved: 'success',
  running: 'info',
  warning: 'warning',
  success: 'success',
  info: 'info',
  disabled: 'danger',
  error: 'danger',
  blocked: 'danger'
} as const;

type AuditTableProps = {
  auditLogs?: AuditLog[];
};

export default function AuditTable({ auditLogs = defaultAuditLogs }: AuditTableProps) {
  return (
    <Card id="audit">
      <div className="mb-6">
        <p className="section-kicker">Audit Log</p>
        <h2 className="section-title">Immutable Event Trail Preview</h2>
        <p className="mt-3 max-w-2xl text-sm text-engine-muted">
          Mock audit entries show how engine decisions, checks, and simulation outcomes are tracked.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[780px] text-left text-sm">
          <thead className="border-b border-white/10 text-xs uppercase tracking-[0.16em] text-engine-muted">
            <tr>
              <th className="py-3 pr-4">Time</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Symbol</th>
              <th className="px-4 py-3">Event</th>
              <th className="px-4 py-3">Details</th>
              <th className="py-3 pl-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {auditLogs.map((log) => (
              <tr key={log.id} className="transition hover:bg-white/[0.04]">
                <td className="py-4 pr-4 font-mono text-xs text-slate-300">{log.time}</td>
                <td className="px-4 py-4">
                  <Badge variant={statusVariant[log.status]}>{log.type}</Badge>
                </td>
                <td className="px-4 py-4 text-slate-200">{log.symbol}</td>
                <td className="px-4 py-4 font-medium text-slate-100">{log.event}</td>
                <td className="px-4 py-4 text-engine-muted">{log.details}</td>
                <td className="py-4 pl-4">
                  <Badge variant={statusVariant[log.status]}>{log.status}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

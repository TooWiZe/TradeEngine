import type { AuditLog } from '../types/engine';

export const auditLogs: AuditLog[] = [
  {
    id: 'AUD-001',
    time: '18:02:12',
    type: 'signal',
    symbol: 'BTC/PHP',
    event: 'Signal generated',
    details: 'BUY signal created with 72% confidence.',
    status: 'success'
  },
  {
    id: 'AUD-002',
    time: '18:02:13',
    type: 'risk',
    symbol: 'BTC/PHP',
    event: 'Risk approved',
    details: 'Exposure, stop-loss, and cooldown checks passed.',
    status: 'approved'
  },
  {
    id: 'AUD-003',
    time: '18:02:14',
    type: 'simulation',
    symbol: 'BTC/PHP',
    event: 'Simulation started',
    details: 'Paper execution model opened a simulated BUY.',
    status: 'running'
  },
  {
    id: 'AUD-004',
    time: '18:04:52',
    type: 'simulation',
    symbol: 'BTC/PHP',
    event: 'Simulation won',
    details: 'Take-profit reached in mock execution.',
    status: 'success'
  },
  {
    id: 'AUD-005',
    time: '18:05:00',
    type: 'performance',
    symbol: 'BTC/PHP',
    event: 'Performance updated',
    details: 'Equity curve and win-rate metrics refreshed.',
    status: 'info'
  },
  {
    id: 'AUD-006',
    time: '18:05:30',
    type: 'system',
    symbol: 'ENGINE',
    event: 'Engine heartbeat',
    details: 'Computation service reported healthy mock state.',
    status: 'running'
  },
  {
    id: 'AUD-007',
    time: '18:06:02',
    type: 'config',
    symbol: 'ENGINE',
    event: 'Config updated',
    details: 'Minimum confidence changed to 70%.',
    status: 'info'
  },
  {
    id: 'AUD-008',
    time: '18:06:20',
    type: 'risk',
    symbol: 'BTC/PHP',
    event: 'Cooldown check',
    details: 'Cooldown guard active for 15 minutes.',
    status: 'warning'
  }
];

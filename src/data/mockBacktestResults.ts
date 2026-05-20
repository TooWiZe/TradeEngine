export type BacktestRow = {
  id: string;
  period: string;
  symbol: string;
  signal: 'BUY' | 'SELL' | 'WAIT';
  result: 'WIN' | 'LOSS' | 'SKIPPED';
  pnl: string;
};

export const performanceSeries = [
  { name: 'W1', equity: 100000, drawdown: 0 },
  { name: 'W2', equity: 102800, drawdown: -0.8 },
  { name: 'W3', equity: 101900, drawdown: -1.6 },
  { name: 'W4', equity: 105600, drawdown: -0.5 },
  { name: 'W5', equity: 108400, drawdown: -0.3 },
  { name: 'W6', equity: 107100, drawdown: -2.1 },
  { name: 'W7', equity: 111900, drawdown: -0.7 },
  { name: 'W8', equity: 116200, drawdown: -0.4 }
];

export const backtestStats = [
  { label: 'Test Period', value: '90 days' },
  { label: 'Total Signals Tested', value: '428' },
  { label: 'Win Rate', value: '61.8%' },
  { label: 'Loss Rate', value: '38.2%' },
  { label: 'Net Profit/Loss', value: '+16.2%' },
  { label: 'Profit Factor', value: '1.74' },
  { label: 'Maximum Drawdown', value: '-6.8%' },
  { label: 'Average Win', value: '+2.9%' },
  { label: 'Average Loss', value: '-1.7%' },
  { label: 'Expectancy', value: '+0.91R' }
];

export const backtestRows: BacktestRow[] = [
  { id: 'BT-301', period: 'Week 8', symbol: 'BTC/PHP', signal: 'BUY', result: 'WIN', pnl: '+3.8%' },
  { id: 'BT-300', period: 'Week 8', symbol: 'ETH/PHP', signal: 'WAIT', result: 'SKIPPED', pnl: '0.0%' },
  { id: 'BT-299', period: 'Week 7', symbol: 'BTC/PHP', signal: 'SELL', result: 'LOSS', pnl: '-1.4%' },
  { id: 'BT-298', period: 'Week 7', symbol: 'SOL/PHP', signal: 'BUY', result: 'WIN', pnl: '+2.2%' },
  { id: 'BT-297', period: 'Week 6', symbol: 'BTC/PHP', signal: 'BUY', result: 'WIN', pnl: '+4.1%' }
];

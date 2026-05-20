export type MarketPoint = {
  time: string;
  price: number;
  volume: number;
  signalScore: number;
  pnl: number;
};

export type IndicatorValue = {
  label: string;
  value: string;
  status: 'success' | 'warning' | 'info';
};

export const marketSeries: MarketPoint[] = [
  { time: '09:00', price: 3718200, volume: 118, signalScore: 48, pnl: 0 },
  { time: '10:00', price: 3725400, volume: 132, signalScore: 54, pnl: 0.3 },
  { time: '11:00', price: 3719600, volume: 125, signalScore: 52, pnl: 0.1 },
  { time: '12:00', price: 3732800, volume: 149, signalScore: 61, pnl: 0.8 },
  { time: '13:00', price: 3741100, volume: 171, signalScore: 68, pnl: 1.2 },
  { time: '14:00', price: 3737600, volume: 158, signalScore: 64, pnl: 1.0 },
  { time: '15:00', price: 3750200, volume: 184, signalScore: 72, pnl: 1.7 },
  { time: '16:00', price: 3754800, volume: 191, signalScore: 74, pnl: 2.0 },
  { time: '17:00', price: 3749200, volume: 177, signalScore: 69, pnl: 1.6 },
  { time: '18:00', price: 3761800, volume: 206, signalScore: 76, pnl: 2.4 }
];

export const ohlcvSummary = [
  { label: 'Open', value: 'PHP 3,718,200' },
  { label: 'High', value: 'PHP 3,761,800' },
  { label: 'Low', value: 'PHP 3,719,600' },
  { label: 'Close', value: 'PHP 3,761,800' },
  { label: 'Volume', value: '1,611 BTC' }
];

export const indicatorValues: IndicatorValue[] = [
  { label: 'RSI', value: '58.4', status: 'success' },
  { label: 'MACD', value: '+1420', status: 'success' },
  { label: 'EMA Trend', value: 'Bullish', status: 'success' },
  { label: 'SMA Trend', value: 'Bullish', status: 'success' },
  { label: 'ATR', value: '1.8%', status: 'warning' },
  { label: 'Volume', value: '+18% avg', status: 'info' }
];

export const simulations = [
  {
    id: 'SIM-1048',
    side: 'BUY',
    entry: 'PHP 3,728,400',
    exit: 'PHP 3,761,800',
    pnl: '+PHP 1,840',
    result: 'WIN'
  },
  {
    id: 'SIM-1047',
    side: 'WAIT',
    entry: 'N/A',
    exit: 'N/A',
    pnl: 'PHP 0',
    result: 'SKIPPED'
  },
  {
    id: 'SIM-1046',
    side: 'SELL',
    entry: 'PHP 3,708,000',
    exit: 'PHP 3,724,600',
    pnl: '-PHP 780',
    result: 'LOSS'
  },
  {
    id: 'SIM-1045',
    side: 'BUY',
    entry: 'PHP 3,664,200',
    exit: 'PHP 3,701,900',
    pnl: '+PHP 2,140',
    result: 'WIN'
  }
];

export const riskControls = [
  { label: 'Minimum Confidence', value: 70, suffix: '%' },
  { label: 'Stop-Loss Percent', value: 2.5, suffix: '%' },
  { label: 'Take-Profit Percent', value: 5, suffix: '%' },
  { label: 'Max Trade Amount', value: 25000, suffix: ' PHP' },
  { label: 'Daily Loss Limit', value: 5000, suffix: ' PHP' },
  { label: 'Cooldown Minutes', value: 15, suffix: ' min' }
];

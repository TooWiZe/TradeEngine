import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  CheckCircle2,
  Cpu,
  Database,
  Gauge,
  History,
  LineChart,
  Loader2,
  Lock,
  Play,
  Power,
  RefreshCcw,
  ShieldCheck,
  SlidersHorizontal,
  TabletSmartphone,
  Terminal,
  TrendingUp,
  WalletCards,
  Zap
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import Header from '../components/Header';
import Sidebar from '../components/Sidebar';
import Card from '../components/Card';
import MetricCard from '../components/MetricCard';
import Badge, { type BadgeVariant } from '../components/Badge';
import ChartPanel from '../components/ChartPanel';
import RiskControlPanel from '../components/RiskControlPanel';
import AuditTable from '../components/AuditTable';
import FeatureChecklist from '../components/FeatureChecklist';
import HistoricalDataPanel from '../components/HistoricalDataPanel';
import StrategyComparisonPanel from '../components/StrategyComparisonPanel';
import EvaluationRunnerPanel from '../components/EvaluationRunnerPanel';
import StudyModePanel from '../components/StudyModePanel';
import MarketDataSourcePanel from '../components/MarketDataSourcePanel';
import OnlineCollectedDataPanel from '../components/OnlineCollectedDataPanel';
import {
  indicatorValues,
  marketSeries,
  ohlcvSummary,
  simulations
} from '../data/mockMarketData';
import { auditLogs as initialAuditLogs } from '../data/mockAuditLogs';
import { backtestRows, performanceSeries } from '../data/mockBacktestResults';
import {
  createAuditLog,
  runMockAnalysis,
  runMockBacktest,
  runMockSimulation
} from '../services/mockEngineService';
import {
  activateKillSwitch,
  analyzeMarket,
  getAuditLogs,
  getHealth,
  resetEngine,
  runBacktest,
  runSimulation,
  updateEngineConfig
} from '../services/engineApiService';
import type { PublicCollectedCandles } from '../services/publicMarketDataService';
import type { AnalysisResult, BacktestResult, EngineState, SimulationResult } from '../types/engine';

const features = [
  { title: 'Market Analysis', icon: LineChart },
  { title: 'Signal Generation', icon: Zap },
  { title: 'Risk Management', icon: ShieldCheck },
  { title: 'Simulation Engine', icon: Play },
  { title: 'Backtesting', icon: History },
  { title: 'Performance Analytics', icon: BarChart3 },
  { title: 'Audit Logging', icon: Terminal },
  { title: 'Configuration Control', icon: SlidersHorizontal }
];

const featureSummary = [
  'Real-time market data analysis',
  'Advanced technical indicators',
  'Intelligent signal generation',
  'Comprehensive risk management',
  'Paper trading simulation',
  'Historical backtesting',
  'Performance analytics',
  'Complete audit logging',
  'Configuration management',
  'Kill switch protection'
];

const safetyItems = [
  'Simulation Only Mode',
  'No Real Money Trading',
  'No Auto Order Execution',
  'No Withdrawal Automation',
  'All Actions Are Logged',
  'Risk Management Enforced',
  'Kill Switch Protection'
];

const reasoningSummary = [
  'EMA trend is bullish',
  'MACD shows bullish crossover',
  'RSI is within acceptable range',
  'Volume is above average',
  'Price is above support level'
];

const colorPalette = [
  { label: 'Background', value: '#05070c', className: 'bg-[#05070c]' },
  { label: 'Panel', value: '#0b111c', className: 'bg-[#0b111c]' },
  { label: 'Buy / Success', value: '#22c55e', className: 'bg-green-400' },
  { label: 'Sell / Danger', value: '#ef4444', className: 'bg-red-400' },
  { label: 'Warning', value: '#f59e0b', className: 'bg-amber-400' },
  { label: 'System Info', value: '#38bdf8', className: 'bg-sky-400' }
];

const responsivePreviews = [
  { label: 'Desktop', size: '1440px', columns: 'grid-cols-4', icon: Gauge },
  { label: 'Laptop', size: '1280px', columns: 'grid-cols-3', icon: LineChart },
  { label: 'Tablet', size: '768px', columns: 'grid-cols-2', icon: TabletSmartphone },
  { label: 'Mobile', size: '390px', columns: 'grid-cols-1', icon: WalletCards }
];

const initialEngineState: EngineState = {
  engineMode: 'SIMULATION_ONLY',
  engineStatus: 'RUNNING',
  killSwitchEnabled: false,
  currentSignal: 'WAIT',
  confidence: 50,
  riskLevel: 'Medium',
  cooldownActive: false
};

  const initialBacktestMetrics: BacktestResult = {
  symbol: 'BTC/PHP',
  timeframe: '15m',
  totalCandles: 56,
  winRate: 61.8,
  lossRate: 38.2,
  netProfitLoss: 16.2,
  profitFactor: 1.74,
  maxDrawdown: -6.8,
  totalSignals: 428,
  averageWin: 2.9,
  averageLoss: -1.7,
  simulationOnly: true,
  label: 'SIMULATION/BACKTEST ONLY'
};

type ConnectionMode = 'BACKEND_API' | 'FRONTEND_MOCK';
type ApiStatus = 'ONLINE' | 'OFFLINE' | 'CHECKING';
type DisplayMarketDataSource = 'LOCAL_MOCK' | 'IMPORTED_DATASET' | 'GITHUB_COLLECTED';

function resultVariant(result: string): BadgeVariant {
  if (result === 'WIN') return 'success';
  if (result === 'LOSS') return 'danger';
  if (result === 'SKIPPED') return 'neutral';
  return 'info';
}

function signalVariant(signal: string): BadgeVariant {
  if (signal === 'BUY') return 'buy';
  if (signal === 'SELL') return 'sell';
  if (signal === 'WAIT') return 'wait';
  return 'avoid';
}

export default function EnginePortfolio() {
  const [engineState, setEngineState] = useState<EngineState>(initialEngineState);
  const [auditLogs, setAuditLogs] = useState(initialAuditLogs);
  const [latestSimulationResult, setLatestSimulationResult] = useState<SimulationResult | null>(null);
  const [isSimulationRunning, setIsSimulationRunning] = useState(false);
  const [latestBacktestResult, setLatestBacktestResult] = useState<BacktestResult>(initialBacktestMetrics);
  const [latestAnalysisResult, setLatestAnalysisResult] = useState<AnalysisResult | null>(null);
  const [connectionMode, setConnectionMode] = useState<ConnectionMode>('FRONTEND_MOCK');
  const [apiStatus, setApiStatus] = useState<ApiStatus>('CHECKING');
  const [displayMarketDataSource, setDisplayMarketDataSource] =
    useState<DisplayMarketDataSource>('LOCAL_MOCK');
  const [collectedCandles, setCollectedCandles] = useState<PublicCollectedCandles | null>(null);

  const addAuditLog = (log: ReturnType<typeof createAuditLog>) => {
    setAuditLogs((currentLogs) => [log, ...currentLogs]);
  };

  const refreshBackendAuditLogs = async () => {
    const logs = await getAuditLogs();
    setAuditLogs(logs);
  };

  useEffect(() => {
    let active = true;

    getHealth()
      .then(async () => {
        if (!active) return;
        setConnectionMode('BACKEND_API');
        setApiStatus('ONLINE');
        await refreshBackendAuditLogs();
      })
      .catch(() => {
        if (!active) return;
        setConnectionMode('FRONTEND_MOCK');
        setApiStatus('OFFLINE');
      });

    return () => {
      active = false;
    };
  }, []);

  const handleRunMockAnalysis = () => {
    if (engineState.killSwitchEnabled) return;

    const analysis = runMockAnalysis();
    setLatestAnalysisResult(analysis);
    setEngineState((currentState) => ({
      ...currentState,
      currentSignal: analysis.signal,
      confidence: analysis.confidence,
      riskLevel: analysis.riskLevel,
      engineStatus: 'RUNNING',
      cooldownActive: analysis.riskLevel === 'High'
    }));
    addAuditLog(
      createAuditLog({
        type: 'signal',
        symbol: 'BTC/PHP',
        event: 'Mock analysis completed',
        details: `${analysis.signal} signal generated with ${analysis.confidence}% confidence.`,
        status: analysis.riskLevel === 'High' ? 'warning' : 'success'
      })
    );
  };

  const handleRunEngineAnalysis = async () => {
    if (connectionMode !== 'BACKEND_API' || apiStatus !== 'ONLINE') {
      handleRunMockAnalysis();
      return;
    }

    try {
      const analysis = await analyzeMarket({ symbol: 'BTC/PHP', timeframe: '15m' });
      setLatestAnalysisResult(analysis);
      setEngineState((currentState) => ({
        ...currentState,
        currentSignal: analysis.signal,
        confidence: analysis.confidence,
        riskLevel: analysis.riskLevel,
        engineStatus: analysis.signal === 'AVOID' ? 'DISABLED' : 'RUNNING',
        cooldownActive: analysis.riskLevel === 'High'
      }));
      await refreshBackendAuditLogs();
    } catch {
      setConnectionMode('FRONTEND_MOCK');
      setApiStatus('OFFLINE');
      handleRunMockAnalysis();
    }
  };

  const handleKillSwitch = async () => {
    if (connectionMode === 'BACKEND_API' && apiStatus === 'ONLINE') {
      try {
        const config = await activateKillSwitch();
        setEngineState((currentState) => ({
          ...currentState,
          engineMode: config.engineMode,
          engineStatus: config.engineStatus,
          killSwitchEnabled: config.killSwitchEnabled,
          currentSignal: config.currentSignal ?? 'AVOID',
          confidence: config.confidence ?? 0,
          riskLevel: 'High',
          cooldownActive: true
        }));
        await refreshBackendAuditLogs();
        return;
      } catch {
        setConnectionMode('FRONTEND_MOCK');
        setApiStatus('OFFLINE');
      }
    }

    setEngineState({
      engineMode: 'SIMULATION_ONLY',
      engineStatus: 'DISABLED',
      killSwitchEnabled: true,
      currentSignal: 'AVOID',
      confidence: 0,
      riskLevel: 'High',
      cooldownActive: true
    });
    addAuditLog(
      createAuditLog({
        type: 'system',
        symbol: 'ENGINE',
        event: 'Kill switch activated',
        details: 'Engine decisions are disabled in simulation mode.',
        status: 'disabled'
      })
    );
  };

  const handleResetEngine = async () => {
    if (connectionMode === 'BACKEND_API' && apiStatus === 'ONLINE') {
      try {
        const config = await resetEngine();
        setEngineState({
          engineMode: config.engineMode,
          engineStatus: config.engineStatus,
          killSwitchEnabled: config.killSwitchEnabled,
          currentSignal: config.currentSignal ?? 'WAIT',
          confidence: config.confidence ?? 50,
          riskLevel: 'Medium',
          cooldownActive: false
        });
        await refreshBackendAuditLogs();
        return;
      } catch {
        setConnectionMode('FRONTEND_MOCK');
        setApiStatus('OFFLINE');
      }
    }

    setEngineState(initialEngineState);
    addAuditLog(
      createAuditLog({
        type: 'system',
        symbol: 'ENGINE',
        event: 'Simulation engine reset',
        details: 'Mock engine state restored to RUNNING with WAIT signal.',
        status: 'running'
      })
    );
  };

  const handleRunSimulation = async () => {
    if (engineState.killSwitchEnabled || isSimulationRunning) return;

    if (connectionMode === 'BACKEND_API' && apiStatus === 'ONLINE') {
      setIsSimulationRunning(true);

      try {
        const simulation = await runSimulation({
          symbol: 'BTC/PHP',
          side: 'BUY',
          entryPrice: 3500000,
          amount: 1000
        });
        setLatestSimulationResult(simulation);
        await refreshBackendAuditLogs();
      } catch {
        setConnectionMode('FRONTEND_MOCK');
        setApiStatus('OFFLINE');
      } finally {
        setIsSimulationRunning(false);
      }

      return;
    }

    setIsSimulationRunning(true);
    addAuditLog(
      createAuditLog({
        type: 'simulation',
        symbol: 'BTC/PHP',
        event: 'Paper trade simulation running',
        details: 'Mock paper simulation is evaluating entry, exit, stop-loss, and take-profit.',
        status: 'running'
      })
    );

    window.setTimeout(() => {
      const simulation = runMockSimulation();
      setLatestSimulationResult(simulation);
      setIsSimulationRunning(false);
      addAuditLog(
        createAuditLog({
          type: 'simulation',
          symbol: simulation.symbol,
          event: 'Paper trade simulation completed',
          details: `${simulation.side} simulation finished with ${simulation.profitLossPercent}% mock P/L.`,
          status: simulation.result === 'WIN' ? 'success' : 'warning'
        })
      );
    }, 900);
  };

  const handleRunBacktest = async () => {
    if (connectionMode === 'BACKEND_API' && apiStatus === 'ONLINE') {
      try {
        const metrics = await runBacktest({
          symbol: 'BTC/PHP',
          timeframe: '15m',
          period: '30D'
        });
        setLatestBacktestResult(metrics);
        await refreshBackendAuditLogs();
        return;
      } catch {
        setConnectionMode('FRONTEND_MOCK');
        setApiStatus('OFFLINE');
      }
    }

    const metrics = runMockBacktest();
    setLatestBacktestResult(metrics);
    addAuditLog(
      createAuditLog({
        type: 'performance',
        symbol: 'ENGINE',
        event: 'Mock backtest completed',
        details: `${metrics.totalSignals} mock signals tested with ${metrics.winRate}% win rate.`,
        status: 'info'
      })
    );
  };

  const handleRiskControlChange = async (label: string, value: number, suffix: string) => {
    const configKeys: Record<string, Parameters<typeof updateEngineConfig>[0]> = {
      'Minimum Confidence': { minimumConfidence: value },
      'Stop-Loss Percent': { stopLossPercent: value },
      'Take-Profit Percent': { takeProfitPercent: value },
      'Max Trade Amount': { maxTradeAmount: value },
      'Daily Loss Limit': { dailyLossLimit: value },
      'Cooldown Minutes': { cooldownMinutes: value }
    };

    if (connectionMode === 'BACKEND_API' && apiStatus === 'ONLINE' && configKeys[label]) {
      try {
        await updateEngineConfig(configKeys[label]);
        await refreshBackendAuditLogs();
        return;
      } catch {
        setConnectionMode('FRONTEND_MOCK');
        setApiStatus('OFFLINE');
      }
    }

    addAuditLog(
      createAuditLog({
        type: 'config',
        symbol: 'ENGINE',
        event: 'Risk setting changed',
        details: `${label} set to ${value}${suffix}. Simulation-only setting; no real order execution.`,
        status: 'info'
      })
    );
  };

  const formatPhp = (value: number) =>
    `PHP ${Math.abs(value).toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
  const signedPhp = (value: number) => `${value >= 0 ? '+' : '-'}${formatPhp(value)}`;
  const signedPercent = (value: number) => `${value >= 0 ? '+' : ''}${value}%`;

  const signalTone =
    engineState.currentSignal === 'BUY'
      ? 'green'
      : engineState.currentSignal === 'SELL'
        ? 'red'
        : engineState.currentSignal === 'WAIT'
          ? 'amber'
          : 'slate';
  const riskTone =
    engineState.riskLevel === 'Low'
      ? 'green'
      : engineState.riskLevel === 'Medium'
        ? 'amber'
        : 'red';
  const riskApproved = !engineState.killSwitchEnabled && engineState.riskLevel !== 'High';
  const SimulationIcon = isSimulationRunning ? Loader2 : Play;
  const activeReasoningSummary = latestAnalysisResult?.reasoningSummary ?? reasoningSummary;
  const activeInvalidatingCondition =
    latestAnalysisResult?.invalidatingCondition ?? 'Signal is invalid if price closes below support.';
  const apiStatusLabel =
    apiStatus === 'ONLINE'
      ? 'Backend API Online'
      : apiStatus === 'OFFLINE'
        ? 'Frontend Mock Fallback'
        : 'Checking API';
  const apiStatusVariant: BadgeVariant =
    apiStatus === 'ONLINE' ? 'success' : apiStatus === 'OFFLINE' ? 'warning' : 'info';
  const activeIndicatorValues = latestAnalysisResult?.indicators
    ? [
        { label: 'SMA', value: latestAnalysisResult.indicators.sma.toLocaleString('en-US') },
        { label: 'EMA', value: latestAnalysisResult.indicators.ema.toLocaleString('en-US') },
        { label: 'RSI', value: String(latestAnalysisResult.indicators.rsi) },
        { label: 'MACD', value: String(latestAnalysisResult.indicators.macd.macd) },
        { label: 'ATR', value: latestAnalysisResult.indicators.atr.toLocaleString('en-US') },
        { label: 'Support', value: latestAnalysisResult.indicators.support.toLocaleString('en-US') },
        { label: 'Resistance', value: latestAnalysisResult.indicators.resistance.toLocaleString('en-US') },
        { label: 'Volume', value: latestAnalysisResult.indicators.volumeCondition.replace('_', ' ') }
      ]
    : indicatorValues;
  const latestSimulationDisplay = latestSimulationResult
    ? {
        side: latestSimulationResult.side,
        entry: formatPhp(latestSimulationResult.entryPrice),
        exit: formatPhp(latestSimulationResult.exitPrice),
        stopLoss: formatPhp(latestSimulationResult.stopLoss),
        takeProfit: formatPhp(latestSimulationResult.takeProfit),
        pnl: signedPhp(latestSimulationResult.profitLoss),
        pnlPercent: signedPercent(latestSimulationResult.profitLossPercent),
        result: latestSimulationResult.result
      }
    : {
        side: 'BUY',
        entry: 'PHP 3,728,400',
        exit: 'PHP 3,761,800',
        stopLoss: 'PHP 3,635,190',
        takeProfit: 'PHP 3,914,820',
        pnl: '+PHP 1,840',
        pnlPercent: '+3.2%',
        result: 'WIN'
      };

  const collectedMarketSeries =
    collectedCandles?.candles.map((candle) => ({
      time: new Date(candle.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      price: candle.close
    })) ?? [];
  const activeMarketSeries =
    displayMarketDataSource === 'GITHUB_COLLECTED' && collectedMarketSeries.length > 0
      ? collectedMarketSeries
      : marketSeries;
  const marketChartSubtitle =
    displayMarketDataSource === 'GITHUB_COLLECTED' && collectedMarketSeries.length > 0
      ? 'GitHub Actions collected read-only candles for simulation display.'
      : displayMarketDataSource === 'IMPORTED_DATASET'
        ? 'Imported dataset display is handled in the Historical Data section; mock preview remains shown here.'
        : 'Portfolio visualization placeholder for OHLCV market analysis.';

  const metricCards = [
    { label: 'Symbol', value: 'BTC/PHP', detail: 'Mock market pair', icon: <Database size={16} />, tone: 'blue' as const },
    { label: 'Last Price', value: 'PHP 3,761,800', detail: '+1.18% mock session', icon: <TrendingUp size={16} />, tone: 'green' as const },
    { label: '24H Volume', value: '1,611 BTC', detail: 'Volume above baseline', icon: <BarChart3 size={16} />, tone: 'blue' as const },
    { label: 'Signal', value: engineState.currentSignal, detail: `${engineState.confidence}% confidence`, icon: <Zap size={16} />, tone: signalTone as 'green' | 'red' | 'amber' | 'slate' },
    { label: 'Risk Level', value: engineState.riskLevel.toUpperCase(), detail: riskApproved ? 'Approved with limits' : 'Blocked by guardrails', icon: <AlertTriangle size={16} />, tone: riskTone as 'green' | 'red' | 'amber' },
    { label: 'Latency', value: '42 ms', detail: 'Local mock runtime', icon: <Activity size={16} />, tone: 'blue' as const }
  ];

  const backtestMetricCards = [
    { label: 'Test Period', value: latestBacktestResult.period ?? '90 days' },
    { label: 'Symbol', value: latestBacktestResult.symbol ?? 'BTC/PHP' },
    { label: 'Timeframe', value: latestBacktestResult.timeframe ?? '15m' },
    { label: 'Total Candles', value: String(latestBacktestResult.totalCandles ?? 56) },
    { label: 'Total Signals Tested', value: String(latestBacktestResult.totalSignals) },
    { label: 'Win Rate', value: `${latestBacktestResult.winRate}%` },
    { label: 'Loss Rate', value: `${latestBacktestResult.lossRate}%` },
    { label: 'Net Profit/Loss', value: signedPercent(latestBacktestResult.netProfitLoss) },
    { label: 'Profit Factor', value: String(latestBacktestResult.profitFactor) },
    { label: 'Maximum Drawdown', value: `${latestBacktestResult.maxDrawdown}%` },
    { label: 'Average Win', value: signedPercent(latestBacktestResult.averageWin) },
    { label: 'Average Loss', value: `${latestBacktestResult.averageLoss}%` },
    { label: 'Dataset', value: latestBacktestResult.datasetId ?? 'Mock candles' }
  ];

  return (
    <div className="min-h-screen text-slate-100">
      <Header />
      <main>
        <section className="section-shell pb-0 pt-6">
          <div className="rounded-lg border border-amber-400/30 bg-amber-400/10 p-4 text-sm font-semibold leading-6 text-amber-100">
            PRIVATE DEVELOPMENT MODE - SIMULATION ONLY. This dashboard does not place real trades,
            does not connect to an exchange, does not manage real funds, and must not be deployed
            to a company server without proper approval.
          </div>
          <div className="mt-3 rounded-lg border border-sky-400/25 bg-sky-400/10 p-4 text-sm font-semibold leading-6 text-sky-100">
            Backend API connection is local-only and simulation-only.
          </div>
        </section>
        {/* Project Cover / Portfolio Header */}
        <section id="cover" className="section-shell pt-10">
          <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
            >
              <Badge variant="info">APP TRADING ENGINE</Badge>
              <p className="mt-5 text-sm font-semibold uppercase tracking-[0.24em] text-engine-muted">
                Engine Only · Simulation First
              </p>
              <h1 className="mt-4 max-w-4xl text-5xl font-semibold tracking-normal text-white sm:text-6xl lg:text-7xl">
                Project Design Portfolio
              </h1>
              <p className="mt-6 max-w-3xl text-base leading-7 text-slate-300 sm:text-lg">
                A backend-powered trading evaluation engine that analyzes market data, generates
                signals, applies risk management, runs simulations, backtests strategies, and
                provides performance analytics.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="#dashboard"
                  className="focus-ring inline-flex items-center gap-2 rounded-md bg-sky-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-300"
                >
                  <Cpu size={18} /> View Engine Dashboard
                </a>
                <a
                  href="#safety"
                  className="focus-ring inline-flex items-center gap-2 rounded-md border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm font-semibold text-red-200 transition hover:bg-red-400/15"
                >
                  <Lock size={18} /> Safety Limits
                </a>
              </div>
            </motion.div>
            <Card className="border-amber-400/30 bg-amber-400/10">
              <div className="flex items-start gap-4">
                <span className="rounded-lg border border-amber-400/30 bg-amber-400/15 p-3 text-amber-300">
                  <AlertTriangle />
                </span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-200">
                    ENGINE MODE: SIMULATION ONLY
                  </p>
                  <h2 className="mt-3 text-3xl font-semibold text-white">No real trades. No real funds.</h2>
                  <p className="mt-3 text-sm leading-6 text-amber-100/85">
                    Engine for evaluation only. This portfolio uses mock data, local UI state, and
                    static examples. It does not store API keys, connect to exchanges, place orders,
                    or automate withdrawals.
                  </p>
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <Badge variant="danger">No Real Money Trading</Badge>
                    <Badge variant="warning">Mock Data Only</Badge>
                    <Badge variant="info">API Ready Concept</Badge>
                    <Badge variant="success">Risk First</Badge>
                  </div>
                </div>
              </div>
            </Card>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card key={feature.title} className="p-4">
                  <Icon size={22} className="mb-4 text-engine-blue" />
                  <h3 className="font-semibold text-slate-50">{feature.title}</h3>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Main Dashboard Screen */}
        <section id="dashboard" className="section-shell">
          <div className="mb-6">
            <p className="section-kicker">Main Dashboard Screen</p>
            <h2 className="section-title">Engine Operations Preview</h2>
          </div>
          <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
            <Sidebar />
            <div className="grid gap-5">
              <div className="rounded-lg border border-white/10 bg-[#070d16] p-4">
                <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="warning">Engine Mode: Simulation Only</Badge>
                    <Badge variant={engineState.engineStatus === 'RUNNING' ? 'success' : 'danger'}>
                      Engine Status: {engineState.engineStatus}
                    </Badge>
                    <Badge variant={apiStatusVariant}>{apiStatusLabel}</Badge>
                    <Badge variant="danger">No Real Money Trading</Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRunEngineAnalysis}
                      disabled={connectionMode === 'FRONTEND_MOCK' && engineState.killSwitchEnabled}
                      className="focus-ring inline-flex items-center gap-2 rounded-md border border-sky-400/30 bg-sky-400/10 px-4 py-2 text-sm font-semibold text-sky-200 transition hover:bg-sky-400/15 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <Cpu size={16} /> {connectionMode === 'BACKEND_API' ? 'Run Engine Analysis' : 'Run Mock Analysis'}
                    </button>
                    <button
                      type="button"
                      onClick={handleRunSimulation}
                      disabled={engineState.killSwitchEnabled || isSimulationRunning}
                      className="focus-ring inline-flex items-center gap-2 rounded-md border border-green-400/30 bg-green-400/10 px-4 py-2 text-sm font-semibold text-green-200 transition hover:bg-green-400/15 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <SimulationIcon size={16} className={isSimulationRunning ? 'animate-spin' : ''} />
                      {isSimulationRunning ? 'Simulation Running' : 'Run Simulation'}
                    </button>
                    <button
                      type="button"
                      onClick={handleRunBacktest}
                      className="focus-ring inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
                    >
                      <History size={16} /> {connectionMode === 'BACKEND_API' ? 'Run Backtest' : 'Run Historical Mock Backtest'}
                    </button>
                    <button
                      type="button"
                      onClick={handleResetEngine}
                      className="focus-ring inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
                    >
                      <RefreshCcw size={16} /> Reset Simulation Engine
                    </button>
                    <button
                      type="button"
                      onClick={handleKillSwitch}
                      className="focus-ring inline-flex items-center gap-2 rounded-md border border-red-400/40 bg-red-500/15 px-4 py-2 text-sm font-semibold text-red-200 transition hover:bg-red-500/25"
                    >
                      <Power size={16} /> Kill Switch
                    </button>
                    <button
                      type="button"
                      className="focus-ring inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
                    >
                      <Bell size={16} /> Alerts
                    </button>
                  </div>
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {metricCards.map((metric) => (
                  <MetricCard key={metric.label} {...metric} />
                ))}
              </div>
              {engineState.killSwitchEnabled ? (
                <div className="rounded-lg border border-red-400/30 bg-red-500/10 p-4 text-sm font-semibold text-red-200">
                  Kill Switch Active - Engine decisions are disabled.
                </div>
              ) : null}
              <div className="grid gap-5 xl:grid-cols-[1.3fr_0.7fr]">
                <ChartPanel
                  title="BTC/PHP Price Chart"
                  subtitle="Mock intraday market stream for engine evaluation."
                  data={marketSeries}
                  dataKey="price"
                  xKey="time"
                />
                <div className="grid gap-5">
                  <Card>
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold">Signal Output</h3>
                      <Badge variant={signalVariant(engineState.currentSignal)}>
                        {engineState.currentSignal}
                      </Badge>
                    </div>
                    <p className="mt-4 text-4xl font-semibold text-green-300">
                      {engineState.confidence}%
                    </p>
                    <p className="mt-2 text-sm text-engine-muted">Confidence score from mock indicators.</p>
                  </Card>
                  <Card>
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold">Risk Check Summary</h3>
                      <Badge variant={riskApproved ? 'success' : 'danger'}>
                        {riskApproved ? 'Approved' : 'Blocked'}
                      </Badge>
                    </div>
                    <p className="mt-4 text-sm leading-6 text-engine-muted">
                      {riskApproved
                        ? 'Stop-loss, daily loss, maximum trade amount, and cooldown checks are inside configured bounds.'
                        : 'Engine decisions are disabled until the simulation engine is reset or risk improves.'}
                    </p>
                  </Card>
                </div>
              </div>
              <div className="grid gap-5 lg:grid-cols-2">
                <Card>
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-lg font-semibold">Simulation Summary</h3>
                    <Badge variant={isSimulationRunning ? 'info' : resultVariant(latestSimulationDisplay.result)}>
                      <span
                        className={`mr-2 h-2 w-2 rounded-full ${
                          isSimulationRunning ? 'animate-pulse bg-sky-300' : 'bg-current'
                        }`}
                      />
                      {isSimulationRunning ? 'RUNNING' : latestSimulationDisplay.result}
                    </Badge>
                  </div>
                  <div className="mt-5 grid gap-3 sm:grid-cols-3">
                    <MetricCard
                      label="Side"
                      value={latestSimulationDisplay.side}
                      tone={latestSimulationDisplay.side === 'BUY' ? 'green' : 'red'}
                    />
                    <MetricCard
                      label="Mock P/L"
                      value={latestSimulationDisplay.pnl}
                      tone={latestSimulationDisplay.result === 'WIN' ? 'green' : 'red'}
                    />
                    <MetricCard
                      label="Result"
                      value={latestSimulationDisplay.result}
                      tone={latestSimulationDisplay.result === 'WIN' ? 'green' : 'red'}
                    />
                  </div>
                </Card>
                <Card>
                  <h3 className="text-lg font-semibold">Performance Overview</h3>
                  <div className="mt-5 grid gap-3 sm:grid-cols-3">
                    <MetricCard label="Win Rate" value={`${latestBacktestResult.winRate}%`} tone="green" />
                    <MetricCard label="Drawdown" value={`${latestBacktestResult.maxDrawdown}%`} tone="amber" />
                    <MetricCard label="Profit Factor" value={String(latestBacktestResult.profitFactor)} tone="blue" />
                  </div>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* Market Data Screen */}
        <section id="market-data" className="section-shell">
          <div className="mb-5">
            <MarketDataSourcePanel
              connectionMode={connectionMode}
              apiStatus={apiStatus}
              onAuditRefresh={refreshBackendAuditLogs}
            />
          </div>
          <div className="mb-5">
            <OnlineCollectedDataPanel onCandlesLoaded={setCollectedCandles} />
          </div>
          <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
            <Card>
              <p className="section-kicker">Market Data Screen</p>
              <h2 className="section-title">Market Feed Preview</h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium text-slate-200">
                  Display Data Source
                  <select
                    value={displayMarketDataSource}
                    onChange={(event) => setDisplayMarketDataSource(event.target.value as DisplayMarketDataSource)}
                    className="focus-ring mt-2 w-full rounded-md border border-white/10 bg-engine-panel px-3 py-3 text-slate-100"
                  >
                    <option value="LOCAL_MOCK">Local Mock</option>
                    <option value="IMPORTED_DATASET">Imported Dataset</option>
                    <option value="GITHUB_COLLECTED">GitHub Collected Read-Only Data</option>
                  </select>
                </label>
                <label className="text-sm font-medium text-slate-200">
                  Symbol Selector
                  <select className="focus-ring mt-2 w-full rounded-md border border-white/10 bg-engine-panel px-3 py-3 text-slate-100">
                    <option>BTC/PHP</option>
                    <option>ETH/PHP</option>
                    <option>SOL/PHP</option>
                  </select>
                </label>
                <label className="text-sm font-medium text-slate-200">
                  Timeframe Selector
                  <select className="focus-ring mt-2 w-full rounded-md border border-white/10 bg-engine-panel px-3 py-3 text-slate-100">
                    <option>1H</option>
                    <option>4H</option>
                    <option>1D</option>
                  </select>
                </label>
              </div>
              <button
                type="button"
                className="focus-ring mt-5 inline-flex items-center gap-2 rounded-md border border-sky-400/30 bg-sky-400/10 px-4 py-3 text-sm font-semibold text-sky-200 transition hover:bg-sky-400/15"
              >
                <RefreshCcw size={16} /> Refresh Mock Feed
              </button>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {ohlcvSummary.map((item) => (
                  <div key={item.label} className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
                    <p className="text-xs uppercase tracking-[0.16em] text-engine-muted">{item.label}</p>
                    <p className="mt-2 font-semibold text-slate-50">{item.value}</p>
                  </div>
                ))}
              </div>
              <div className="mt-5">
                <Badge variant="info">
                  Market data status: {displayMarketDataSource === 'GITHUB_COLLECTED'
                    ? 'GitHub read-only public JSON'
                    : connectionMode === 'BACKEND_API'
                      ? 'Backend Mock API'
                      : 'Frontend Mock Data'}
                </Badge>
              </div>
            </Card>
            <ChartPanel
              title="Candlestick-Style Line Placeholder"
              subtitle={marketChartSubtitle}
              data={activeMarketSeries}
              dataKey="price"
              xKey="time"
            />
          </div>
        </section>

        {/* Signal Analysis Screen */}
        <section id="signals" className="section-shell">
          <Card>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <p className="section-kicker">Signal Analysis Screen</p>
                <h2 className="section-title">Detailed Signal Evaluation</h2>
                <p className="mt-3 max-w-2xl text-sm text-engine-muted">
                  The engine combines indicators into a mock confidence score before risk controls
                  approve or reject simulation.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant={signalVariant(engineState.currentSignal)}>
                  Signal: {engineState.currentSignal}
                </Badge>
                <Badge variant="info">Confidence: {engineState.confidence}%</Badge>
                <Badge variant={riskTone === 'green' ? 'success' : riskTone === 'red' ? 'danger' : 'warning'}>
                  Risk Level: {engineState.riskLevel}
                </Badge>
              </div>
            </div>
            <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_1fr_0.8fr]">
              <div className="rounded-lg border border-white/10 bg-engine-card/70 p-5">
                <h3 className="font-semibold text-slate-50">Reasoning Summary</h3>
                <ul className="mt-4 space-y-3">
                  {activeReasoningSummary.map((item) => (
                    <li key={item} className="flex items-center gap-3 text-sm text-slate-300">
                      <CheckCircle2 size={17} className="text-green-300" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-white/10 bg-engine-card/70 p-5">
                <h3 className="font-semibold text-slate-50">Indicator Values</h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {activeIndicatorValues.map((indicator) => (
                    <div key={indicator.label} className="rounded-md border border-white/10 bg-black/20 p-3">
                      <p className="text-xs uppercase tracking-[0.16em] text-engine-muted">
                        {indicator.label}
                      </p>
                      <p className="mt-2 font-semibold text-slate-100">{indicator.value}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-lg border border-amber-400/25 bg-amber-400/10 p-5">
                <AlertTriangle className="text-amber-300" />
                <h3 className="mt-4 font-semibold text-amber-100">Invalidating Condition</h3>
                <p className="mt-3 text-sm leading-6 text-amber-100/80">
                  {activeInvalidatingCondition}
                </p>
              </div>
            </div>
          </Card>
        </section>

        {/* Risk Management Screen */}
        <section className="section-shell">
          <RiskControlPanel onControlChange={handleRiskControlChange} />
        </section>

        {/* Simulation Screen */}
        <section id="simulation" className="section-shell">
          <Card>
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="section-kicker">Simulation Screen</p>
                <h2 className="section-title">Paper Trading Simulation</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleRunSimulation}
                  disabled={engineState.killSwitchEnabled || isSimulationRunning}
                  className="focus-ring inline-flex items-center gap-2 rounded-md border border-green-400/30 bg-green-400/10 px-4 py-2 text-sm font-semibold text-green-200 transition hover:bg-green-400/15 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <SimulationIcon size={16} className={isSimulationRunning ? 'animate-spin' : ''} />
                  {isSimulationRunning ? 'Simulation Running' : 'Run Simulation'}
                </button>
                <Badge variant="warning">This is a simulated trade only. No real exchange order was placed.</Badge>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {[
                ['Side', latestSimulationDisplay.side, latestSimulationDisplay.side === 'BUY' ? 'green' : 'red'],
                ['Entry Price', latestSimulationDisplay.entry, 'blue'],
                ['Exit Price', latestSimulationDisplay.exit, 'blue'],
                ['Stop-Loss', latestSimulationDisplay.stopLoss, 'red'],
                ['Take-Profit', latestSimulationDisplay.takeProfit, 'green'],
                ['P/L Amount', latestSimulationDisplay.pnl, latestSimulationDisplay.result === 'WIN' ? 'green' : 'red'],
                ['P/L Percent', latestSimulationDisplay.pnlPercent, latestSimulationDisplay.result === 'WIN' ? 'green' : 'red'],
                ['Result', latestSimulationDisplay.result, latestSimulationDisplay.result === 'WIN' ? 'green' : 'red']
              ].map(([label, value, tone]) => (
                <MetricCard key={label} label={label} value={value} tone={tone as 'green' | 'red' | 'blue'} />
              ))}
            </div>
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-white/10 text-xs uppercase tracking-[0.16em] text-engine-muted">
                  <tr>
                    <th className="py-3 pr-4">Simulation</th>
                    <th className="px-4 py-3">Side</th>
                    <th className="px-4 py-3">Entry</th>
                    <th className="px-4 py-3">Exit</th>
                    <th className="px-4 py-3">P/L</th>
                    <th className="py-3 pl-4">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {latestSimulationResult ? (
                    <tr className="bg-sky-400/[0.04] transition hover:bg-white/[0.04]">
                      <td className="py-4 pr-4 font-mono text-xs text-slate-300">{latestSimulationResult.id}</td>
                      <td className="px-4 py-4">
                        <Badge variant={signalVariant(latestSimulationResult.side)}>{latestSimulationResult.side}</Badge>
                      </td>
                      <td className="px-4 py-4 text-slate-200">{formatPhp(latestSimulationResult.entryPrice)}</td>
                      <td className="px-4 py-4 text-slate-200">{formatPhp(latestSimulationResult.exitPrice)}</td>
                      <td className="px-4 py-4 font-semibold text-slate-100">{signedPhp(latestSimulationResult.profitLoss)}</td>
                      <td className="py-4 pl-4">
                        <Badge variant={resultVariant(latestSimulationResult.result)}>{latestSimulationResult.result}</Badge>
                      </td>
                    </tr>
                  ) : null}
                  {simulations.map((simulation) => (
                    <tr key={simulation.id} className="transition hover:bg-white/[0.04]">
                      <td className="py-4 pr-4 font-mono text-xs text-slate-300">{simulation.id}</td>
                      <td className="px-4 py-4">
                        <Badge variant={signalVariant(simulation.side)}>{simulation.side}</Badge>
                      </td>
                      <td className="px-4 py-4 text-slate-200">{simulation.entry}</td>
                      <td className="px-4 py-4 text-slate-200">{simulation.exit}</td>
                      <td className="px-4 py-4 font-semibold text-slate-100">{simulation.pnl}</td>
                      <td className="py-4 pl-4">
                        <Badge variant={resultVariant(simulation.result)}>{simulation.result}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </section>

        {/* Backtesting Screen */}
        <section id="backtesting" className="section-shell">
          <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
            <Card>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="section-kicker">Backtesting Screen</p>
                  <h2 className="section-title">Historical Performance Snapshot</h2>
                </div>
                <button
                  type="button"
                  onClick={handleRunBacktest}
                  className="focus-ring inline-flex items-center gap-2 rounded-md border border-sky-400/30 bg-sky-400/10 px-4 py-2 text-sm font-semibold text-sky-200 transition hover:bg-sky-400/15"
                >
                  <History size={16} /> {connectionMode === 'BACKEND_API' ? 'Run Backtest' : 'Run Historical Mock Backtest'}
                </button>
              </div>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {backtestMetricCards.map((stat) => (
                  <div key={stat.label} className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
                    <p className="text-xs uppercase tracking-[0.16em] text-engine-muted">{stat.label}</p>
                    <p className="mt-2 text-lg font-semibold text-slate-50">{stat.value}</p>
                  </div>
                ))}
              </div>
            </Card>
            <ChartPanel
              title="Performance Chart"
              subtitle="Mock backtest equity curve for portfolio presentation."
              data={performanceSeries}
              dataKey="equity"
              xKey="name"
              variant="performance"
            />
          </div>
          <Card className="mt-5">
            <h3 className="text-lg font-semibold text-slate-50">Backtest Result Table</h3>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-white/10 text-xs uppercase tracking-[0.16em] text-engine-muted">
                  <tr>
                    <th className="py-3 pr-4">ID</th>
                    <th className="px-4 py-3">Period</th>
                    <th className="px-4 py-3">Symbol</th>
                    <th className="px-4 py-3">Signal</th>
                    <th className="px-4 py-3">Result</th>
                    <th className="py-3 pl-4">P/L</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {backtestRows.map((row) => (
                    <tr key={row.id} className="transition hover:bg-white/[0.04]">
                      <td className="py-4 pr-4 font-mono text-xs text-slate-300">{row.id}</td>
                      <td className="px-4 py-4 text-slate-200">{row.period}</td>
                      <td className="px-4 py-4 text-slate-200">{row.symbol}</td>
                      <td className="px-4 py-4">
                        <Badge variant={signalVariant(row.signal)}>{row.signal}</Badge>
                      </td>
                      <td className="px-4 py-4">
                        <Badge variant={resultVariant(row.result)}>{row.result}</Badge>
                      </td>
                      <td className="py-4 pl-4 font-semibold text-slate-100">{row.pnl}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </section>

        {/* Historical Data Import Screen */}
        <section id="historical-data" className="section-shell">
          <HistoricalDataPanel
            connectionMode={connectionMode}
            apiStatus={apiStatus}
            onBacktestComplete={setLatestBacktestResult}
            onAuditRefresh={refreshBackendAuditLogs}
          />
        </section>

        {/* Strategy Comparison Screen */}
        <section id="strategy-comparison" className="section-shell">
          <StrategyComparisonPanel
            connectionMode={connectionMode}
            apiStatus={apiStatus}
            onAuditRefresh={refreshBackendAuditLogs}
          />
        </section>

        {/* Evaluation Runner Screen */}
        <section id="evaluation-runner" className="section-shell">
          <EvaluationRunnerPanel
            connectionMode={connectionMode}
            apiStatus={apiStatus}
            onAuditRefresh={refreshBackendAuditLogs}
          />
        </section>

        {/* 30-Day Simulation Study Mode */}
        <section id="study-mode" className="section-shell">
          <StudyModePanel
            connectionMode={connectionMode}
            apiStatus={apiStatus}
            onAuditRefresh={refreshBackendAuditLogs}
          />
        </section>

        {/* Audit Log Screen */}
        <section className="section-shell">
          <AuditTable auditLogs={auditLogs} />
        </section>

        {/* Responsive Design Section */}
        <section id="responsive" className="section-shell">
          <Card>
            <p className="section-kicker">Responsive Design</p>
            <h2 className="section-title">Viewport Layout Previews</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {responsivePreviews.map((preview) => {
                const Icon = preview.icon;
                return (
                  <div key={preview.label} className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-slate-50">{preview.label}</p>
                        <p className="text-xs text-engine-muted">{preview.size}</p>
                      </div>
                      <Icon size={20} className="text-engine-blue" />
                    </div>
                    <div className={`grid ${preview.columns} gap-2`}>
                      {Array.from({ length: preview.label === 'Mobile' ? 4 : 8 }).map((_, index) => (
                        <span
                          key={index}
                          className="h-8 rounded-md border border-sky-400/20 bg-sky-400/10"
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </section>

        {/* Design System Section */}
        <section id="design-system" className="section-shell">
          <Card>
            <p className="section-kicker">Design System</p>
            <h2 className="section-title">Fintech Interface Tokens</h2>
            <div className="mt-6 grid gap-5 lg:grid-cols-2">
              <div>
                <h3 className="mb-3 font-semibold text-slate-50">Color Palette</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {colorPalette.map((color) => (
                    <div key={color.label} className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
                      <span className={`block h-10 rounded-md border border-white/10 ${color.className}`} />
                      <p className="mt-3 font-medium text-slate-100">{color.label}</p>
                      <p className="font-mono text-xs text-engine-muted">{color.value}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="grid gap-5">
                <div className="rounded-lg border border-white/10 bg-engine-card/70 p-5">
                  <h3 className="font-semibold text-slate-50">Typography</h3>
                  <p className="mt-3 text-3xl font-semibold">Dashboard Heading</p>
                  <p className="mt-2 text-sm text-engine-muted">
                    Inter/system font stack with compact labels and readable data density.
                  </p>
                </div>
                <div className="rounded-lg border border-white/10 bg-engine-card/70 p-5">
                  <h3 className="font-semibold text-slate-50">Buttons, Badges, Cards, Sliders</h3>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button className="rounded-md bg-sky-400 px-4 py-2 text-sm font-semibold text-slate-950">
                      Primary
                    </button>
                    <button className="rounded-md border border-red-400/40 bg-red-400/10 px-4 py-2 text-sm font-semibold text-red-200">
                      Kill Switch
                    </button>
                    <Badge variant="buy">BUY</Badge>
                    <Badge variant="sell">SELL</Badge>
                    <Badge variant="wait">WAIT</Badge>
                    <Badge variant="avoid">AVOID</Badge>
                  </div>
                  <input
                    aria-label="Design system slider sample"
                    className="mt-5 w-full accent-sky-400"
                    type="range"
                    defaultValue="72"
                  />
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Badge variant="success">Online</Badge>
                    <Badge variant="warning">Medium Risk</Badge>
                    <Badge variant="info">Config Ready</Badge>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </section>

        {/* Key Features Summary */}
        <section id="features" className="section-shell">
          <FeatureChecklist
            kicker="Key Features Summary"
            title="Engine Capabilities"
            description="Portfolio checklist for the computation engine, analytics layer, and operational controls."
            items={featureSummary}
          />
        </section>

        {/* Safety and Security Section */}
        <section id="safety" className="section-shell">
          <FeatureChecklist
            kicker="Safety and Security"
            title="Hard Safety Boundaries"
            description="The interface is intentionally scoped to education, evaluation, mock signals, and paper simulation."
            items={safetyItems}
          />
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-black/30">
        <div className="section-shell py-8">
          <div className="mb-6 rounded-lg border border-sky-400/25 bg-sky-400/10 p-4 text-sm font-semibold leading-6 text-sky-100">
            If hosted on a company server, this application must be registered, approved, and
            monitored according to company IT/security policy.
          </div>
          <div className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
            <div className="grid gap-2 text-sm">
              <p>
                <span className="text-engine-muted">Project Status:</span>{' '}
                <span className="font-semibold text-green-300">COMPLETE</span>
              </p>
              <p>
                <span className="text-engine-muted">Engine Version:</span>{' '}
                <span className="font-semibold text-slate-100">1.0.0</span>
              </p>
              <p>
                <span className="text-engine-muted">Last Updated:</span>{' '}
                <span className="font-semibold text-slate-100">May 20, 2026</span>
              </p>
            </div>
            <p className="text-sm leading-6 text-engine-muted">
              This engine is for educational and evaluation purposes only. It does not provide
              financial advice, place real trades, connect to exchanges, or manage real funds.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

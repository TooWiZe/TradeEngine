import { useState } from 'react';
import { Lock, Power, SlidersHorizontal } from 'lucide-react';
import Card from './Card';
import Badge from './Badge';
import { riskControls } from '../data/mockMarketData';

const controlMaximums: Record<string, number> = {
  'Minimum Confidence': 100,
  'Stop-Loss Percent': 20,
  'Take-Profit Percent': 30,
  'Max Trade Amount': 100000,
  'Daily Loss Limit': 25000,
  'Cooldown Minutes': 120
};

type RiskControlPanelProps = {
  onControlChange?: (label: string, value: number, suffix: string) => void;
};

export default function RiskControlPanel({ onControlChange }: RiskControlPanelProps) {
  const [controls, setControls] = useState(riskControls);
  const [killSwitchPreview, setKillSwitchPreview] = useState(false);
  const [manualOverride, setManualOverride] = useState(false);

  const updateControl = (label: string, value: number) => {
    setControls((currentControls) =>
      currentControls.map((control) =>
        control.label === label ? { ...control, value } : control
      )
    );
  };

  return (
    <Card id="risk">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="section-kicker">Risk Management</p>
          <h2 className="section-title">Configuration Guardrails</h2>
          <p className="mt-3 max-w-2xl text-sm text-engine-muted">
            Interactive mock controls show how the engine would evaluate risk before a mock
            simulation is allowed to proceed.
          </p>
        </div>
        <Badge variant="success">Risk Status: Approved</Badge>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="grid gap-4 sm:grid-cols-2">
          {controls.map((control) => (
            <label key={control.label} className="rounded-lg border border-white/10 bg-engine-card/70 p-4">
              <span className="flex items-center justify-between gap-3 text-sm font-medium text-slate-200">
                {control.label}
                <span className="text-engine-blue">
                  {control.value}
                  {control.suffix}
                </span>
              </span>
              <input
                type="range"
                min="0"
                max={controlMaximums[control.label] ?? 100}
                step={control.label.includes('Percent') ? 0.5 : 1}
                value={control.value}
                onChange={(event) => {
                  const nextValue = Number(event.target.value);
                  updateControl(control.label, nextValue);
                  onControlChange?.(control.label, nextValue, control.suffix);
                }}
                className="mt-4 w-full accent-sky-400"
                aria-label={control.label}
              />
            </label>
          ))}
        </div>
        <div className="grid gap-4">
          <div className="rounded-lg border border-green-400/20 bg-green-400/10 p-4">
            <div className="flex items-center gap-3 text-green-300">
              <Lock size={18} />
              <span className="font-semibold">All risk parameters are within acceptable limits.</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge variant="info">Simulation-only controls</Badge>
              <Badge variant="danger">No real order execution</Badge>
            </div>
          </div>
          <div className="grid gap-3">
            {[
              { label: 'Kill Switch', enabled: killSwitchPreview, setEnabled: setKillSwitchPreview },
              { label: 'Manual Override', enabled: manualOverride, setEnabled: setManualOverride }
            ].map((item) => (
              <button
                type="button"
                key={item.label}
                onClick={() => item.setEnabled((enabled) => !enabled)}
                className="flex items-center justify-between rounded-lg border border-white/10 bg-engine-card/70 p-4"
              >
                <span className="flex items-center gap-3 text-sm font-semibold text-slate-100">
                  {item.label === 'Kill Switch' ? <Power size={18} /> : <SlidersHorizontal size={18} />}
                  {item.label}
                </span>
                <span
                  className={`h-6 w-11 rounded-full p-1 transition ${
                    item.enabled ? 'bg-red-400/80' : 'bg-slate-600'
                  }`}
                >
                  <span
                    className={`block h-4 w-4 rounded-full bg-white transition ${
                      item.enabled ? 'translate-x-5' : ''
                    }`}
                  />
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

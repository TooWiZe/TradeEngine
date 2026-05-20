import { useState } from 'react';
import { Lock } from 'lucide-react';
import EnginePortfolio from './pages/EnginePortfolio';

export default function App() {
  const [accessPhrase, setAccessPhrase] = useState('');
  const [accessGranted, setAccessGranted] = useState(false);

  if (!accessGranted) {
    return (
      <main className="min-h-screen bg-engine-bg px-4 py-8 text-slate-100">
        <section className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-3xl items-center">
          <div className="w-full rounded-lg border border-white/10 bg-engine-panel p-6 shadow-glow sm:p-8">
            <div className="flex items-start gap-4">
              <span className="rounded-lg border border-sky-400/25 bg-sky-400/10 p-3 text-sky-300">
                <Lock size={22} />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-engine-blue">
                  Development Access Gate
                </p>
                <h1 className="mt-3 text-3xl font-semibold text-white">Private Mock Engine Dashboard</h1>
              </div>
            </div>
            <label className="mt-8 block text-sm font-medium text-slate-200">
              Password
              <input
                type="password"
                value={accessPhrase}
                onChange={(event) => setAccessPhrase(event.target.value)}
                className="focus-ring mt-2 w-full rounded-md border border-white/10 bg-engine-bg px-3 py-3 text-slate-100"
                placeholder="Enter password"
              />
            </label>
            <button
              type="button"
              disabled={accessPhrase !== '34.17.39Engine'}
              onClick={() => setAccessGranted(true)}
              className="focus-ring mt-5 rounded-md bg-sky-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Enter Private Development Mode
            </button>
          </div>
        </section>
      </main>
    );
  }

  return <EnginePortfolio />;
}

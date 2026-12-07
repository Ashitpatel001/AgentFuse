import { useState } from "react";

export default function CalculatorSection() {
  const [costPerTurn, setCostPerTurn] = useState(0.06);
  const [loopsWithoutBreaker, setLoopsWithoutBreaker] = useState(65);
  const [incidentsPerMonth, setIncidentsPerMonth] = useState(12);

  const unhaltedCost = costPerTurn * loopsWithoutBreaker * incidentsPerMonth;
  const haltedCost = costPerTurn * 4 * incidentsPerMonth;
  const saved = Math.max(0, unhaltedCost - haltedCost);
  const pct = unhaltedCost > 0 ? Math.round((haltedCost / unhaltedCost) * 100) : 0;

  return (
    <section className="max-w-6xl mx-auto px-6 pt-12 border-t border-[var(--border)]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
        <div>
          <span className="font-mono text-[11px] font-bold text-[var(--brand)] uppercase tracking-wider">
            04 · EXPOSURE MODEL
          </span>
          <h2 className="text-2xl font-bold tracking-tight text-[var(--text)] mt-1">
            Cap runaway spend automatically
          </h2>
        </div>
        <span className="text-[12px] font-mono text-[var(--muted)]">Breaker trips at 4 identical calls</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
        <div className="md:col-span-5 border border-[var(--border)] rounded-[var(--radius-panel)] bg-[var(--surface-1)] p-4 space-y-3 font-mono text-[12px]">
          <div>
            <label htmlFor="calc-cost-per-turn" className="text-[var(--muted)] block mb-1 text-[11px]">
              Cost per turn ($)
            </label>
            <input
              id="calc-cost-per-turn"
              type="number"
              step="0.01"
              min="0.01"
              max="5"
              value={costPerTurn}
              onChange={(e) => setCostPerTurn(Math.max(0.001, parseFloat(e.target.value) || 0.01))}
              className="w-full h-9 px-3 rounded-[var(--radius-control)] bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)]"
            />
          </div>
          <div>
            <label htmlFor="calc-loop-iterations" className="text-[var(--muted)] block mb-1 text-[11px]">
              Uncapped loop turns
            </label>
            <input
              id="calc-loop-iterations"
              type="number"
              min="5"
              max="300"
              value={loopsWithoutBreaker}
              onChange={(e) => setLoopsWithoutBreaker(Math.max(5, parseInt(e.target.value, 10) || 5))}
              className="w-full h-9 px-3 rounded-[var(--radius-control)] bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)]"
            />
          </div>
          <div>
            <label htmlFor="calc-incident-rate" className="text-[var(--muted)] block mb-1 text-[11px]">
              Incidents / month
            </label>
            <input
              id="calc-incident-rate"
              type="number"
              min="1"
              max="100"
              value={incidentsPerMonth}
              onChange={(e) => setIncidentsPerMonth(Math.max(1, parseInt(e.target.value, 10) || 1))}
              className="w-full h-9 px-3 rounded-[var(--radius-control)] bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)]"
            />
          </div>
        </div>

        <div className="md:col-span-7 border border-[var(--border)] rounded-[var(--radius-panel)] bg-[var(--surface-1)] p-5 flex flex-col justify-between gap-4 font-mono">
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-[12px] mb-1">
                <span className="text-[var(--muted)]">Without breaker ({loopsWithoutBreaker} turns)</span>
                <span className="font-bold text-[var(--critical)] tabular-nums">${unhaltedCost.toFixed(2)} / mo</span>
              </div>
              <div className="h-2.5 rounded-full bg-[var(--surface-3)] overflow-hidden">
                <div className="h-full bg-[var(--critical)] w-full" />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[12px] mb-1">
                <span className="text-[var(--muted)]">With AgentFuse (4 turns)</span>
                <span className="font-bold text-[var(--ok)] tabular-nums">${haltedCost.toFixed(2)} / mo</span>
              </div>
              <div className="h-2.5 rounded-full bg-[var(--surface-3)] overflow-hidden">
                <div className="h-full bg-[var(--ok)]" style={{ width: `${Math.max(4, pct)}%` }} />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between text-[13px]">
            <span className="text-[var(--text)] font-sans font-semibold">Monthly exposure capped</span>
            <span className="text-[18px] font-bold text-[var(--ok)] tabular-nums">-${saved.toFixed(2)} / mo</span>
          </div>
        </div>
      </div>
    </section>
  );
}

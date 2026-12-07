export default function FleetSection() {
  return (
    <section className="max-w-6xl mx-auto px-6 pt-12 border-t border-[var(--border)]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
        <div>
          <span className="font-mono text-[11px] font-bold text-[var(--brand)] uppercase tracking-wider">
            01 · AGENT MAPPING
          </span>
          <h2 className="text-2xl font-bold tracking-tight text-[var(--text)] mt-1">
            Visual tracking built for agents
          </h2>
        </div>
        <p className="text-[13px] text-[var(--muted)] max-w-md">
          Inspect live execution graphs, hash loops, and spend ceilings without reading raw log walls.
        </p>
      </div>

      {/* Bento 3-Card Visual Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-[12px]">
        {/* Card 1: Fleet Topology */}
        <div className="p-4 border border-[var(--border)] rounded-[var(--radius-panel)] bg-[var(--surface-1)] space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-sans font-semibold text-[14px] text-[var(--text)]">Fleet Topology</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--ok-surface)] text-[var(--ok)]">LIVE</span>
          </div>
          <div className="space-y-1.5">
            {[
              { name: "support_agent", st: "PAUSED", c: "var(--warning)", cost: "$0.18" },
              { name: "triage_worker", st: "RUNNING", c: "var(--ok)", cost: "$0.04" },
              { name: "billing_bot", st: "RUNNING", c: "var(--ok)", cost: "$0.12" },
            ].map((a) => (
              <div
                key={a.name}
                className="flex items-center justify-between px-2.5 py-1.5 rounded-[var(--radius-sm)] bg-[var(--surface-2)] border border-[var(--border)]"
              >
                <span className="text-[var(--text)] truncate">{a.name}</span>
                <div className="flex items-center gap-2 shrink-0 text-[11px]">
                  <span style={{ color: a.c }}>{a.st}</span>
                  <span className="text-[var(--muted)] tabular-nums">{a.cost}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Card 2: Loop Detection */}
        <div className="p-4 border border-[var(--border)] rounded-[var(--radius-panel)] bg-[var(--surface-1)] space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-sans font-semibold text-[14px] text-[var(--text)]">Hash Loop Trips</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--critical-surface)] text-[var(--critical)]">4 / 4</span>
          </div>
          <div className="p-3 rounded-[var(--radius-control)] bg-[var(--surface-2)] border border-[var(--border)] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[var(--text)] font-semibold">query_crm</span>
              <div className="flex gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--critical)]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--critical)]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--critical)]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--critical)]" />
              </div>
            </div>
            <div className="text-[11px] text-[var(--muted)] flex justify-between">
              <span>sha256:c912f0a1</span>
              <span className="text-[var(--ok)]">12ms</span>
            </div>
          </div>
        </div>

        {/* Card 3: Budget Firewall */}
        <div className="p-4 border border-[var(--border)] rounded-[var(--radius-panel)] bg-[var(--surface-1)] space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-sans font-semibold text-[14px] text-[var(--text)]">Budget Ceilings</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--warning-surface)] text-[var(--warning)]">HTTP 429</span>
          </div>
          <div className="p-3 rounded-[var(--radius-control)] bg-[var(--surface-2)] border border-[var(--border)] space-y-2">
            <div className="flex justify-between text-[11px]">
              <span className="text-[var(--muted)]">Run spend</span>
              <span className="text-[var(--critical)] font-bold">$1.02 / $1.00</span>
            </div>
            <div className="h-2 rounded-full bg-[var(--surface-3)] overflow-hidden">
              <div className="h-full bg-[var(--critical)] w-full" />
            </div>
            <div className="text-[11px] text-[var(--muted)]">Blocked before upstream LLM call</div>
          </div>
        </div>
      </div>
    </section>
  );
}

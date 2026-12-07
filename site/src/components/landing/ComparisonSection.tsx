export default function ComparisonSection() {
  const rows = [
    { metric: "When it fires", log: "Post-run (too late)", fuse: "In-flight (<24ms)" },
    { metric: "Decision engine", log: "LLM-as-a-judge", fuse: "Deterministic SHA-256 + budgets" },
    { metric: "Extra LLM cost", log: "Up to 2x", fuse: "$0 (0 LLMs)" },
    { metric: "State freeze", log: "Alerts only", fuse: "Native LangGraph interrupt / HTTP 429" },
  ];

  return (
    <section className="max-w-6xl mx-auto px-6 pt-12 border-t border-[var(--border)] space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-[var(--text)]">
          Runtime enforcement vs. log analyzers
        </h2>
      </div>

      <div className="border border-[var(--border)] rounded-[var(--radius-panel)] bg-[var(--surface-1)] overflow-hidden text-[13px]">
        <div className="grid grid-cols-3 px-4 py-2.5 bg-[var(--surface-2)] border-b border-[var(--border)] font-mono text-[11px] uppercase text-[var(--muted)] font-semibold">
          <div>Capability</div>
          <div>Post-run Loggers</div>
          <div className="text-[var(--brand)]">AgentFuse</div>
        </div>
        <div className="divide-y divide-[var(--border)]">
          {rows.map((r) => (
            <div key={r.metric} className="grid grid-cols-3 px-4 py-3 items-center gap-4">
              <div className="font-medium text-[var(--text)]">{r.metric}</div>
              <div className="text-[var(--muted)]">{r.log}</div>
              <div className="font-mono text-[12px] text-[var(--ok)] font-medium">{r.fuse}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px] font-mono text-[var(--muted)]">
        {[
          { k: "Scope", v: "App layer / HTTP proxy" },
          { k: "Loop match", v: "Exact SHA-256 signatures" },
          { k: "Integrations", v: "LangGraph · AutoGen · Proxy" },
          { k: "Security", v: "SSRF + CSRF + tenant isolation" },
        ].map((item) => (
          <div key={item.k} className="p-3 rounded-[var(--radius-control)] bg-[var(--surface-1)] border border-[var(--border)]">
            <div className="text-[var(--text)] font-semibold">{item.k}</div>
            <div className="mt-0.5">{item.v}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

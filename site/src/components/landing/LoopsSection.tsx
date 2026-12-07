export default function LoopsSection() {
  return (
    <section className="max-w-6xl mx-auto px-6 pt-12 border-t border-[var(--border)]">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-5 space-y-2.5">
          <span className="font-mono text-[11px] font-bold text-[var(--brand)] uppercase tracking-wider">
            02 · PROXY GATEWAY &amp; SDK
          </span>
          <h2 className="text-2xl font-bold tracking-tight text-[var(--text)]">
            Drop-in gateway or in-process node
          </h2>
          <p className="text-[13px] text-[var(--muted)] leading-relaxed">
            Route OpenAI calls through <code className="text-[var(--text)]">/v1/chat/completions</code> or attach the 3-line LangGraph safety gate.
          </p>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-[11px]">
          <div className="p-4 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface-1)] space-y-2">
            <div className="text-[var(--muted)] uppercase font-semibold">LangGraph Gate</div>
            <pre className="p-2.5 rounded-[var(--radius-control)] bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] overflow-x-auto">
{`fuse = AgentFuse(adapter)
graph.add_node("gate", fuse.safety_gate)`}
            </pre>
          </div>
          <div className="p-4 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface-1)] space-y-2">
            <div className="text-[var(--muted)] uppercase font-semibold">Zero-Code Proxy</div>
            <pre className="p-2.5 rounded-[var(--radius-control)] bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] overflow-x-auto">
{`base_url="http://localhost:8000/v1"
headers={"X-API-Key": "af_live_..."}`}
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}

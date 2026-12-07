import { useState } from "react";
import { Copy, Check } from "lucide-react";

export default function QuickstartSection() {
  const [copiedQuickstart, setCopiedQuickstart] = useState(false);

  const cmd = `git clone https://github.com/Ashitpatel001/AgentFuse.git
cd AgentFuse
docker compose up -d
python scripts/reseed_demo_data.py --confirm-destroy`;

  const handleCopyQuickstart = () => {
    navigator.clipboard.writeText(cmd);
    setCopiedQuickstart(true);
    setTimeout(() => setCopiedQuickstart(false), 1800);
  };

  return (
    <section id="quickstart" className="max-w-6xl mx-auto px-6 pt-12 border-t border-[var(--border)]">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-5 space-y-2.5">
          <span className="font-mono text-[11px] font-bold text-[var(--brand)] uppercase tracking-wider">
            05 · SELF-HOSTED
          </span>
          <h2 className="text-2xl font-bold tracking-tight text-[var(--text)]">
            Run on your own infrastructure
          </h2>
          <p className="text-[13px] text-[var(--muted)]">
            Apache-2.0 · PostgreSQL + optional Redis · Zero external calls.
          </p>
        </div>

        <div className="lg:col-span-7 border border-[var(--border)] rounded-[var(--radius-panel)] bg-[var(--surface-1)] p-4 font-mono text-[12px] space-y-2.5">
          <div className="flex items-center justify-between text-[var(--muted)] border-b border-[var(--border)] pb-2 text-[11px]">
            <span>bash / powershell</span>
            <button
              type="button"
              onClick={handleCopyQuickstart}
              className="inline-flex items-center gap-1 text-[var(--text)] hover:text-[var(--brand)] cursor-pointer"
            >
              {copiedQuickstart ? <Check className="w-3 h-3 text-[var(--ok)]" /> : <Copy className="w-3 h-3" />}
              <span>{copiedQuickstart ? "Copied" : "Copy"}</span>
            </button>
          </div>

          <pre className="text-[var(--text)] overflow-x-auto leading-relaxed">
            <code>{cmd}</code>
          </pre>
        </div>
      </div>
    </section>
  );
}

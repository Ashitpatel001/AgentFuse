import { useState } from "react";
import { ArrowRight, RotateCw, ShieldAlert, CheckCircle2, Play } from "lucide-react";

interface DashboardVisualsProps {
  heroTab: "map" | "fleet" | "incident" | "approve";
}

export default function DashboardVisuals({ heroTab }: DashboardVisualsProps) {
  const [mapMode, setMapMode] = useState<"grouped" | "expanded">("grouped");

  return (
    <div className="p-5 sm:p-6 bg-dot-grid min-h-[260px]">
      {heroTab === "map" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-[12px]">
              <span className="font-semibold text-[var(--text)]">support-router</span>
              <span className="text-[var(--muted)]">·</span>
              <span className="text-[var(--info)]">run_a8f93e11</span>
              <span className="px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--warning-surface)] border border-[var(--warning-border)] text-[var(--warning)] text-[10px]">
                PAUSED AT NODE 3
              </span>
            </div>

            <div className="flex items-center p-0.5 bg-[var(--surface-2)] border border-[var(--border)] rounded-[var(--radius-control)] font-mono text-[11px]">
              <button
                type="button"
                onClick={() => setMapMode("grouped")}
                className={`px-2 py-0.5 rounded-[var(--radius-sm)] cursor-pointer ${
                  mapMode === "grouped" ? "bg-[var(--surface-3)] text-[var(--text)] font-semibold" : "text-[var(--muted)]"
                }`}
              >
                Grouped
              </button>
              <button
                type="button"
                onClick={() => setMapMode("expanded")}
                className={`px-2 py-0.5 rounded-[var(--radius-sm)] cursor-pointer ${
                  mapMode === "expanded" ? "bg-[var(--surface-3)] text-[var(--text)] font-semibold" : "text-[var(--muted)]"
                }`}
              >
                Expanded
              </button>
            </div>
          </div>

          {mapMode === "grouped" ? (
            <div className="flex flex-wrap items-center gap-2.5 py-3">
              {/* Node 1 */}
              <div className="px-3 py-2.5 rounded-[var(--radius-panel)] bg-[var(--surface-1)] border border-[var(--border)] font-mono text-[12px] min-w-[130px]">
                <div className="flex items-center gap-1.5 text-[10px] text-[var(--ok)]">
                  <Play className="w-3 h-3" /> START
                </div>
                <div className="font-semibold text-[var(--text)] mt-0.5">RUN_STARTED</div>
                <div className="text-[10px] text-[var(--muted)] mt-0.5">seq #0 · 1ms</div>
              </div>

              <ArrowRight className="w-4 h-4 text-[var(--faint)] shrink-0" />

              {/* Node 2 */}
              <div className="px-3 py-2.5 rounded-[var(--radius-panel)] bg-[var(--surface-1)] border border-[var(--border)] font-mono text-[12px] min-w-[140px]">
                <div className="text-[10px] text-[var(--info)]">TOOL · OK</div>
                <div className="font-semibold text-[var(--text)] mt-0.5">load_ticket</div>
                <div className="text-[10px] text-[var(--muted)] mt-0.5">34ms · $0.008</div>
              </div>

              <ArrowRight className="w-4 h-4 text-[var(--faint)] shrink-0" />

              {/* Node 3: Repeated Loop */}
              <div className="px-3 py-2.5 rounded-[var(--radius-panel)] bg-[var(--critical-surface)] border border-[var(--critical-border)] font-mono text-[12px] min-w-[180px]">
                <div className="flex items-center justify-between text-[10px] text-[var(--critical)] font-bold">
                  <span className="inline-flex items-center gap-1">
                    <RotateCw className="w-3 h-3" /> LOOP
                  </span>
                  <span className="px-1.5 py-0.2 rounded bg-[var(--critical)] text-white">x4</span>
                </div>
                <div className="font-semibold text-[var(--text)] mt-0.5">query_crm</div>
                <div className="text-[10px] text-[var(--muted)] mt-0.5">args:8a3f91 · $0.180</div>
              </div>

              <ArrowRight className="w-4 h-4 text-[var(--critical)] shrink-0" />

              {/* Node 4: Breaker */}
              <div className="px-3 py-2.5 rounded-[var(--radius-panel)] bg-[var(--warning-surface)] border border-[var(--warning-border)] font-mono text-[12px] min-w-[160px]">
                <div className="flex items-center gap-1 text-[10px] text-[var(--warning)] font-bold">
                  <ShieldAlert className="w-3 h-3" /> SAFETY GATE
                </div>
                <div className="font-semibold text-[var(--text)] mt-0.5">STUCK_LOOP</div>
                <div className="text-[10px] text-[var(--muted)] mt-0.5">Halted in 12ms</div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 py-3 font-mono text-[11px]">
              {[
                { label: "#0 START", sub: "1ms", state: "ok" },
                { label: "#1 load_ticket", sub: "34ms", state: "ok" },
                { label: "#2 query_crm", sub: "8a3f91", state: "warn" },
                { label: "#3 query_crm", sub: "8a3f91", state: "warn" },
                { label: "#4 query_crm", sub: "8a3f91", state: "crit" },
                { label: "#5 HALTED", sub: "STUCK_LOOP", state: "crit" },
              ].map((step) => (
                <div
                  key={step.label}
                  className={`p-2.5 rounded-[var(--radius-control)] border ${
                    step.state === "crit"
                      ? "bg-[var(--critical-surface)] border-[var(--critical-border)] text-[var(--critical)]"
                      : step.state === "warn"
                      ? "bg-[var(--warning-surface)] border-[var(--warning-border)] text-[var(--warning)]"
                      : "bg-[var(--surface-1)] border-[var(--border)] text-[var(--text)]"
                  }`}
                >
                  <div className="font-semibold truncate">{step.label}</div>
                  <div className="text-[10px] opacity-80 mt-0.5">{step.sub}</div>
                </div>
              ))}
            </div>
          )}

          <div className="p-2.5 rounded-[var(--radius-control)] bg-[var(--surface-1)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[var(--muted)]">
            <span>
              SHA-256 matched <strong className="text-[var(--text)]">4 / 4</strong> identical tool calls · 0 upstream LLM waste after pause
            </span>
            <span className="text-[var(--ok)]">Ready for operator review</span>
          </div>
        </div>
      )}

      {heroTab === "fleet" && (
        <div className="space-y-2 font-mono text-[12px]">
          <div className="grid grid-cols-6 py-2 px-3 border-b border-[var(--border)] bg-[var(--surface-1)] text-[var(--muted)] font-semibold uppercase text-[10px] rounded-t-[var(--radius-control)]">
            <div>Agent</div>
            <div>Status</div>
            <div>Gate</div>
            <div>Framework</div>
            <div>Run</div>
            <div className="text-right">Spend</div>
          </div>
          {[
            { agent: "support-router", status: "PAUSED", color: "var(--warning)", fw: "LangGraph", run: "run_a8f93e", cost: "$0.2410" },
            { agent: "code-reviewer", status: "RUNNING", color: "var(--ok)", fw: "LangGraph", run: "run_51c4a2", cost: "$0.0480" },
            { agent: "billing-sync", status: "PAUSED", color: "var(--critical)", fw: "Proxy /v1", run: "run_9c014e", cost: "$1.0200" },
            { agent: "doc-retriever", status: "DONE", color: "var(--muted)", fw: "AutoGen", run: "run_3b119d", cost: "$0.0120" },
          ].map((row) => (
            <div
              key={row.agent}
              className="grid grid-cols-6 py-2 px-3 rounded-[var(--radius-sm)] bg-[var(--surface-1)] border border-[var(--border)] items-center"
            >
              <div className="font-semibold text-[var(--text)] truncate">{row.agent}</div>
              <div className="flex items-center gap-1.5" style={{ color: row.color }}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: row.color }} />
                {row.status}
              </div>
              <div className="text-[var(--ok)]">ACTIVE</div>
              <div className="text-[var(--muted)]">{row.fw}</div>
              <div className="text-[var(--info)]">{row.run}</div>
              <div className="text-right tabular-nums">{row.cost}</div>
            </div>
          ))}
        </div>
      )}

      {heroTab === "incident" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--critical-surface)] text-[var(--critical)] border border-[var(--critical-border)] text-[10px] font-mono font-bold">
                CRITICAL
              </span>
              <span className="font-bold font-mono text-[var(--text)] text-[15px]">STUCK_LOOP</span>
              <span className="text-[12px] font-mono text-[var(--muted)]">support-router · run_a8f93e</span>
            </div>
            <span className="text-[11px] font-mono text-[var(--ok)]">12ms · 0 LLMs</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono text-[12px]">
            <div className="p-2.5 rounded-[var(--radius-control)] bg-[var(--surface-1)] border border-[var(--border)]">
              <div className="text-[10px] text-[var(--muted)]">TOOL</div>
              <div className="font-semibold text-[var(--text)] mt-0.5">query_crm</div>
            </div>
            <div className="p-2.5 rounded-[var(--radius-control)] bg-[var(--surface-1)] border border-[var(--border)]">
              <div className="text-[10px] text-[var(--muted)]">REPETITIONS</div>
              <div className="font-semibold text-[var(--critical)] mt-0.5">4 / 4</div>
            </div>
            <div className="p-2.5 rounded-[var(--radius-control)] bg-[var(--surface-1)] border border-[var(--border)]">
              <div className="text-[10px] text-[var(--muted)]">ARGS SHA-256</div>
              <div className="text-[var(--text)] mt-0.5">8a3f9104c2</div>
            </div>
            <div className="p-2.5 rounded-[var(--radius-control)] bg-[var(--surface-1)] border border-[var(--border)]">
              <div className="text-[10px] text-[var(--muted)]">SPEND AT PAUSE</div>
              <div className="text-[var(--text)] mt-0.5">$0.2410</div>
            </div>
          </div>
        </div>
      )}

      {heroTab === "approve" && (
        <div className="max-w-xl mx-auto p-4 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface-1)] space-y-3 font-mono text-[12px]">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[var(--text)]">RECOVERY PLAN · RESUME</span>
            <span className="px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--ok-surface)] text-[var(--ok)] border border-[var(--ok-border)] text-[10px]">
              LOW RISK · 8/10 VERIFIED
            </span>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] font-sans font-semibold text-[12px]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Approve &amp; Resume
            </span>
            <span className="px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--btn-danger-bg)] border border-[var(--btn-danger-border)] text-[var(--btn-danger-text)] font-sans font-medium text-[12px]">
              Reject
            </span>
          </div>

          <div className="pt-2 border-t border-[var(--border)] text-[11px] text-[var(--muted)]">
            Audit: PLAN_APPROVED by admin@acme.io → RESUMED (SUCCESS)
          </div>
        </div>
      )}
    </div>
  );
}

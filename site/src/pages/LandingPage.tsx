import { useState, lazy, Suspense } from "react";
import { Copy, Check, ExternalLink, Terminal } from "lucide-react";

const DashboardVisuals = lazy(() => import("../components/landing/DashboardVisuals"));
const FleetSection = lazy(() => import("../components/landing/FleetSection"));
const LoopsSection = lazy(() => import("../components/landing/LoopsSection"));
const RecoverySection = lazy(() => import("../components/landing/RecoverySection"));
const CalculatorSection = lazy(() => import("../components/landing/CalculatorSection"));
const QuickstartSection = lazy(() => import("../components/landing/QuickstartSection"));
const ComparisonSection = lazy(() => import("../components/landing/ComparisonSection"));
const FaqAndCtaSection = lazy(() => import("../components/landing/FaqAndCtaSection"));

export function LandingPage() {
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [heroTab, setHeroTab] = useState<"map" | "fleet" | "incident" | "approve">("map");

  const handleCopyPrompt = () => {
    const prompt = `Integrate AgentFuse deterministic safety gate:
pip install agentfuse
from agentfuse import AgentFuse, LangGraphAdapter
fuse = AgentFuse(adapter=LangGraphAdapter(agent_id="my-agent"))
builder.add_node("safety_gate", fuse.safety_gate)`;
    navigator.clipboard.writeText(prompt);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 1800);
  };

  return (
    <div className="space-y-16 pb-20">
      {/* HERO */}
      <section className="pt-12 sm:pt-16 max-w-6xl mx-auto px-6">
        <div className="max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-[var(--radius-sm)] bg-[var(--surface-2)] border border-[var(--border)] text-[11px] font-mono text-[var(--muted)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--ok)]" />
            <span>Self-hosted · Apache-2.0 · &lt;24ms · 0 LLMs in safety path</span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[var(--text)] leading-[1.08]">
            Circuit breakers and execution maps for AI agents.
          </h1>

          <p className="text-[16px] text-[var(--muted)] max-w-xl">
            Map every step, halt tool loops and budget blowouts in flight, and approve safe recovery in one click.
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <a
              href="#quickstart"
              className="px-4 py-2 rounded-[var(--radius-control)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] hover:bg-[var(--btn-primary-hover)] font-medium text-[13px] transition-colors inline-flex items-center gap-1.5"
            >
              <Terminal className="w-3.5 h-3.5" />
              Deploy locally
            </a>

            <button
              type="button"
              onClick={handleCopyPrompt}
              className="px-4 py-2 rounded-[var(--radius-control)] bg-[var(--surface-1)] border border-[var(--border)] text-[var(--text)] font-medium text-[13px] hover:bg-[var(--surface-2)] transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              {copiedPrompt ? <Check className="w-3.5 h-3.5 text-[var(--ok)]" /> : <Copy className="w-3.5 h-3.5 text-[var(--muted)]" />}
              <span>{copiedPrompt ? "Copied snippet" : "Copy 3-line gate"}</span>
            </button>

            <a
              href="http://localhost:5173"
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-2 rounded-[var(--radius-control)] text-[var(--muted)] hover:text-[var(--text)] text-[13px] font-medium transition-colors inline-flex items-center gap-1"
            >
              Open console
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-2 text-[11px] font-mono text-[var(--muted)]">
            <span className="px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)]">
              LangGraph
            </span>
            <span className="px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)]">
              AutoGen
            </span>
            <span className="px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)]">
              OpenAI /v1 Proxy
            </span>
            <span className="px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)]">
              MCP
            </span>
          </div>
        </div>

        {/* DARK PRODUCT FRAME (Mobbin / Linear contrast) */}
        <div className="mt-10 theme-dark bg-[var(--bg)] text-[var(--text)] border border-[var(--border-strong)] rounded-[var(--radius-panel)] shadow-lg overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[var(--border)] bg-[var(--surface-1)] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--critical)]/70" />
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--warning)]/70" />
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--ok)]/70" />
              <span className="ml-2 font-mono text-[11px] text-[var(--muted)]">
                agentfuse-console
              </span>
            </div>

            <div className="flex items-center gap-1 bg-[var(--surface-2)] p-0.5 rounded-[var(--radius-control)] border border-[var(--border)] text-[11px] font-mono">
              {(
                [
                  { id: "map", label: "Agent Map" },
                  { id: "incident", label: "Trip Evidence" },
                  { id: "approve", label: "Approve" },
                  { id: "fleet", label: "Fleet" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setHeroTab(tab.id)}
                  className={`px-2.5 py-1 rounded-[var(--radius-sm)] transition-colors cursor-pointer ${
                    heroTab === tab.id
                      ? "bg-[var(--surface-3)] text-[var(--text)] font-semibold"
                      : "text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <Suspense
            fallback={
              <div className="p-8 min-h-[220px] flex items-center justify-center font-mono text-[12px] text-[var(--muted)]">
                Loading preview...
              </div>
            }
          >
            <DashboardVisuals heroTab={heroTab} />
          </Suspense>
        </div>
      </section>

      <Suspense fallback={<div className="min-h-[120px]" />}>
        <FleetSection />
      </Suspense>

      <Suspense fallback={<div className="min-h-[120px]" />}>
        <LoopsSection />
      </Suspense>

      <Suspense fallback={<div className="min-h-[120px]" />}>
        <RecoverySection />
      </Suspense>

      <Suspense fallback={<div className="min-h-[120px]" />}>
        <CalculatorSection />
      </Suspense>

      <Suspense fallback={<div className="min-h-[120px]" />}>
        <QuickstartSection />
      </Suspense>

      <Suspense fallback={<div className="min-h-[120px]" />}>
        <ComparisonSection />
      </Suspense>

      <Suspense fallback={<div className="min-h-[120px]" />}>
        <FaqAndCtaSection />
      </Suspense>
    </div>
  );
}

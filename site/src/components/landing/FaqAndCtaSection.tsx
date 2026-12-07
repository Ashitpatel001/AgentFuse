import { Link } from "react-router-dom";

const FAQS = [
  {
    q: "Does AgentFuse call an LLM to halt a run?",
    a: "No. Decisions use deterministic SHA-256 digests and integer/budget ceilings in <24ms.",
  },
  {
    q: "How does it pause an active agent?",
    a: "LangGraph nodes trigger interrupt() checkpoints; proxy mode blocks upstream requests with HTTP 429.",
  },
  {
    q: "How do operators resume paused runs?",
    a: "Review the execution map and evidence in the console and click Approve & Resume.",
  },
  {
    q: "Can it run completely air-gapped?",
    a: "Yes. Self-hosted Apache-2.0 with PostgreSQL and optional Redis; zero external calls.",
  },
];

export default function FaqAndCtaSection() {
  return (
    <>
      <section className="max-w-6xl mx-auto px-6 pt-12 border-t border-[var(--border)]">
        <h2 className="text-xl font-bold tracking-tight text-[var(--text)] mb-5">FAQ</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {FAQS.map((item) => (
            <div
              key={item.q}
              className="p-4 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface-1)] space-y-1"
            >
              <h3 className="font-semibold text-[13px] text-[var(--text)]">{item.q}</h3>
              <p className="text-[12px] text-[var(--muted)]">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 pt-10">
        <div className="p-7 border border-[var(--border-strong)] rounded-[var(--radius-panel)] bg-[var(--surface-1)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[var(--text)]">
              Ship autonomous agents with hard safety rails.
            </h2>
            <p className="text-[13px] text-[var(--muted)] mt-0.5">
              Self-host in minutes or open the live console.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href="#quickstart"
              className="px-4 py-2 rounded-[var(--radius-control)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] font-medium text-[12px] hover:bg-[var(--btn-primary-hover)] transition-colors"
            >
              Deploy locally
            </a>
            <Link
              to="/docs"
              className="px-4 py-2 rounded-[var(--radius-control)] bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] font-medium text-[12px] hover:bg-[var(--surface-3)] transition-colors"
            >
              Docs
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

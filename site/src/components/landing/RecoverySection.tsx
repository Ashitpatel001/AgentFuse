export default function RecoverySection() {
  return (
    <section className="max-w-6xl mx-auto px-6 pt-12 border-t border-[var(--border)]">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-5 space-y-2.5">
          <span className="font-mono text-[11px] font-bold text-[var(--brand)] uppercase tracking-wider">
            03 · HUMAN-IN-THE-LOOP
          </span>
          <h2 className="text-2xl font-bold tracking-tight text-[var(--text)]">
            Approve recovery with full audit proof
          </h2>
          <p className="text-[13px] text-[var(--muted)] leading-relaxed">
            Every paused run builds a deterministic recovery plan with verified historical trust and immutable operator attribution.
          </p>
        </div>

        <div className="lg:col-span-7 border border-[var(--border)] rounded-[var(--radius-panel)] bg-[var(--surface-1)] p-4 font-mono text-[12px] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-[var(--radius-control)] bg-[var(--surface-2)] border border-[var(--border)]">
            <div>
              <span className="font-bold text-[var(--text)]">Action: RESUME</span>
              <span className="ml-3 text-[var(--ok)] text-[11px]">8/10 verified</span>
            </div>
            <div className="flex gap-2">
              <span className="px-2.5 py-1 rounded-[var(--radius-control)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] font-sans text-[11px] font-semibold">
                Approve
              </span>
              <span className="px-2.5 py-1 rounded-[var(--radius-control)] border border-[var(--border)] text-[var(--muted)] font-sans text-[11px]">
                Reject
              </span>
            </div>
          </div>

          <div className="text-[11px] text-[var(--muted)] flex flex-wrap justify-between gap-2 px-1">
            <span>PLAN_APPROVED · admin@acme.io (HUMAN)</span>
            <span className="text-[var(--ok)]">RESUMED · SUCCESS</span>
          </div>
        </div>
      </div>
    </section>
  );
}

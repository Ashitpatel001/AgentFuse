import { Link } from "react-router-dom";
import { Zap, ExternalLink } from "lucide-react";

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-[var(--border)] bg-[var(--surface-1)]/90 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-6 h-6 bg-[var(--brand)] rounded-[var(--radius-sm)] flex items-center justify-center text-white">
            <Zap className="w-3.5 h-3.5 fill-current" />
          </div>
          <span className="text-[15px] font-bold tracking-tight text-[var(--text)]">AgentFuse</span>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-2)] border border-[var(--border)] text-[var(--muted)]">
            v0.1
          </span>
        </Link>

        <nav className="flex items-center gap-5 text-[13px] font-medium text-[var(--muted)]">
          <Link to="/docs" className="hover:text-[var(--text)] transition-colors">
            Docs
          </Link>
          <Link to="/blog" className="hover:text-[var(--text)] transition-colors">
            Blog
          </Link>
          <a
            href="https://github.com/Ashitpatel001/AgentFuse"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[var(--text)] transition-colors hidden sm:inline-flex items-center gap-1"
          >
            GitHub
            <ExternalLink className="w-3 h-3" />
          </a>
          <a
            href="http://localhost:5173"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[var(--text)] transition-colors hidden sm:inline-flex items-center gap-1 font-mono text-[12px]"
          >
            Console
            <ExternalLink className="w-3 h-3" />
          </a>
          <a
            href="#quickstart"
            className="px-3 py-1.5 rounded-[var(--radius-control)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] hover:bg-[var(--btn-primary-hover)] transition-colors font-medium text-[12px]"
          >
            Get started
          </a>
        </nav>
      </div>
    </header>
  );
}

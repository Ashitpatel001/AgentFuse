import { useState, useEffect } from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  Activity,
  ShieldAlert,
  LogOut,
  Download,
  Server,
  Layers,
  ExternalLink,
  Zap,
  Settings,
  Search,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useSSE } from "../sse";
import { useAuth } from "../context/AuthContext";
import { ExportAuditModal } from "./ExportAuditModal";
import { CommandPalette } from "./CommandPalette";
import { StatusDot, Kbd, TooltipProvider } from "./ui";
import { api } from "../api";
import { cn } from "../utils";

const navItems = [
  { to: "/", icon: ShieldAlert, label: "Incidents", hint: "I" },
  { to: "/queues", icon: Layers, label: "Live Monitor", hint: "Q" },
  { to: "/runs", icon: Activity, label: "Runs", hint: "E" },
  { to: "/fleet", icon: Server, label: "Fleet", hint: "F" },
  { to: "/settings", icon: Settings, label: "Admin", hint: "S" },
];

function NavItem({
  to,
  icon: Icon,
  label,
  hint,
  end,
  badge,
}: {
  to: string;
  icon: typeof Activity;
  label: string;
  hint?: string;
  end?: boolean;
  badge?: number | null;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          "group relative flex items-center gap-2.5 px-3 py-2 rounded-[var(--radius-control)] text-[13px] font-medium transition-colors",
          isActive
            ? "bg-[var(--surface-2)] text-[var(--text)]"
            : "text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]/60"
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 bg-[var(--brand)] rounded-r-full" />
          )}
          <Icon className={cn("w-4 h-4 shrink-0", isActive ? "text-[var(--brand)]" : "text-[var(--muted)]")} />
          <span className="flex-1 truncate">{label}</span>
          {badge != null && badge > 0 ? (
            <span className="px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--critical-surface)] text-[var(--critical)] border border-[var(--critical-border)] text-[10px] font-mono font-bold tabular-nums leading-none">
              {badge}
            </span>
          ) : hint ? (
            <span className="text-[10px] font-mono text-[var(--faint)] group-hover:text-[var(--muted)]">
              {hint}
            </span>
          ) : null}
        </>
      )}
    </NavLink>
  );
}

export function Layout() {
  useSSE();
  const { user, logout } = useAuth();
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable ||
          Boolean(target.closest("input, textarea, select, [contenteditable='true']")))
      ) {
        return;
      }

      if (
        isExportOpen ||
        isPaletteOpen ||
        Boolean(document.querySelector('[role="dialog"], [data-radix-dialog-content], dialog[open]'))
      ) {
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isExportOpen, isPaletteOpen]);

  const { data: sseStatus = "disconnected" } = useQuery<string>({
    queryKey: ["sse_status"],
    queryFn: () => "disconnected",
    staleTime: Infinity,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const { data: incidentsData } = useQuery({
    queryKey: ["incidents_badge"],
    queryFn: () => api.getIncidents(0, 50),
    refetchInterval: 5000,
  });

  const openCount = incidentsData?.data?.filter((i) => i.status === "OPEN").length || 0;

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex h-screen bg-[var(--bg)] text-[var(--text)] font-sans overflow-hidden">
        {/* Sidebar */}
        <aside className="w-[208px] shrink-0 flex flex-col border-r border-[var(--border)] bg-[var(--surface-1)]">
          <div className="h-12 px-4 flex items-center gap-2 border-b border-[var(--border)]">
            <div className="w-6 h-6 bg-[var(--brand)] rounded-[var(--radius-control)] flex items-center justify-center text-white">
              <Zap className="w-3.5 h-3.5 fill-current" />
            </div>
            <span className="text-[14px] font-bold text-[var(--text)] tracking-tight">AgentFuse</span>
          </div>

          <nav className="flex-1 p-2.5 space-y-0.5 overflow-y-auto">
            {navItems.map((item) => (
              <NavItem
                key={item.to}
                {...item}
                end={item.to === "/"}
                badge={item.to === "/" ? openCount : undefined}
              />
            ))}
          </nav>

          {/* Footer */}
          <div className="p-3 border-t border-[var(--border)] space-y-2.5">
            <div className="flex items-center justify-between px-1" aria-live="polite">
              <span className="text-[11px] font-mono text-[var(--faint)]">Stream</span>
              <div className="flex items-center gap-1.5 font-mono text-[11px] text-[var(--muted)]">
                <StatusDot
                  status={
                    sseStatus === "connected"
                      ? "ok"
                      : sseStatus === "reconnecting"
                      ? "warning"
                      : "critical"
                  }
                  pulse={sseStatus === "reconnecting"}
                />
                <span>
                  {sseStatus === "connected" ? "Live" : sseStatus === "reconnecting" ? "Syncing" : "Offline"}
                </span>
              </div>
            </div>

            {user && (
              <div className="flex items-center gap-2 pt-2 border-t border-[var(--border)]">
                <div className="w-7 h-7 rounded-[var(--radius-control)] bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center text-[11px] font-mono font-bold text-[var(--text)] uppercase shrink-0">
                  {user.email[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[12px] text-[var(--text)] font-medium truncate" title={user.email}>
                    {user.email}
                  </div>
                  <div className="text-[10px] font-mono text-[var(--muted)]">{user.role}</div>
                </div>
                <button
                  onClick={logout}
                  className="p-1.5 rounded-[var(--radius-control)] text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </aside>

        {/* Main Shell */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <header className="h-12 border-b border-[var(--border)] bg-[var(--surface-1)] px-5 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <span className="px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-2)] border border-[var(--border)] text-[11px] font-mono text-[var(--text)]">
                {user?.org_id || "default_org"}
              </span>

              {openCount > 0 ? (
                <NavLink
                  to="/"
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--critical-surface)] border border-[var(--critical-border)] text-[var(--critical)] text-[11px] font-mono font-semibold"
                >
                  <StatusDot status="critical" />
                  {openCount} Open
                </NavLink>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--ok-surface)] border border-[var(--ok-border)] text-[var(--ok)] text-[11px] font-mono font-medium">
                  <StatusDot status="ok" />
                  Nominal
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPaletteOpen(true)}
                className="hidden sm:inline-flex items-center gap-2 h-7 px-2.5 rounded-[var(--radius-control)] bg-[var(--surface-2)] border border-[var(--border)] text-[12px] text-[var(--muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Quick jump</span>
                <Kbd>Ctrl+K</Kbd>
              </button>

              <button
                type="button"
                onClick={() => setIsExportOpen(true)}
                className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-[var(--radius-control)] bg-[var(--surface-2)] border border-[var(--border)] text-[12px] text-[var(--muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span className="hidden md:inline">Export</span>
              </button>

              <a
                href="http://localhost:3000"
                target="_blank"
                rel="noreferrer"
                className="hidden md:inline-flex items-center gap-1 h-7 px-2.5 rounded-[var(--radius-control)] bg-[var(--surface-2)] border border-[var(--border)] text-[12px] text-[var(--muted)] hover:text-[var(--text)] transition-colors"
              >
                Site
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </header>

          <main className="flex-1 overflow-auto bg-[var(--bg)]">
            <Outlet />
          </main>
        </div>

        <ExportAuditModal isOpen={isExportOpen} onClose={() => setIsExportOpen(false)} />
        <CommandPalette isOpen={isPaletteOpen} onClose={() => setIsPaletteOpen(false)} />
      </div>
    </TooltipProvider>
  );
}

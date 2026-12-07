import { useState, useMemo, useEffect, useCallback } from "react";
import { useSearchParams, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api";
import { LoadingState, ErrorState, EmptyState, Badge, StatusDot, Kbd } from "../components/ui";
import { IncidentDetailPane } from "../components/IncidentDetailPane";
import { ShortcutsDialog } from "../components/ShortcutsDialog";
import { relativeTime, cn } from "../utils";
import { Search, ShieldAlert, ChevronLeft, ChevronRight } from "lucide-react";
import { useRole } from "../hooks/useRole";

export function IncidentQueue() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { id: paramId } = useParams<{ id?: string }>();
  const urlSelectedId = paramId || searchParams.get("id");

  const [skip, setSkip] = useState(0);
  const limit = 50;

  const [searchQuery, setSearchQuery] = useState("");
  const [severityFilter, setSeverityFilter] = useState<"ALL" | "CRITICAL" | "HIGH" | "MEDIUM">("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "OPEN" | "RESOLVED">("ALL");

  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isApproveOpen, setIsApproveOpen] = useState(false);
  const [isRejectOpen, setIsRejectOpen] = useState(false);

  const { role, isOperator } = useRole();
  const canAct = role !== "UNKNOWN" && isOperator;

  const { data, isLoading, error } = useQuery({
    queryKey: ["incidents", skip, limit],
    queryFn: () => api.getIncidents(skip, limit),
    refetchOnWindowFocus: false,
    refetchInterval: 5000,
  });

  const incidents = data?.data || [];
  const total = data?.total || 0;

  const filtered = useMemo(() => {
    return incidents
      .filter((item) => {
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const hit =
            item.run_id?.toLowerCase().includes(q) ||
            item.failure_type?.toLowerCase().includes(q) ||
            item.agent_id?.toLowerCase().includes(q) ||
            item.incident_id?.toLowerCase().includes(q);
          if (!hit) return false;
        }
        if (severityFilter !== "ALL" && item.severity !== severityFilter) return false;
        if (statusFilter !== "ALL" && item.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.status === "OPEN" && b.status !== "OPEN") return -1;
        if (a.status !== "OPEN" && b.status === "OPEN") return 1;
        return new Date(b.triggered_at).getTime() - new Date(a.triggered_at).getTime();
      });
  }, [incidents, searchQuery, severityFilter, statusFilter]);

  const selectedIndex = useMemo(() => {
    if (!filtered.length) return -1;
    if (!urlSelectedId) return 0;
    const foundIdx = filtered.findIndex((i) => i.incident_id === urlSelectedId);
    return foundIdx !== -1 ? foundIdx : 0;
  }, [filtered, urlSelectedId]);

  const selectedIncident =
    selectedIndex >= 0 && selectedIndex < filtered.length ? filtered[selectedIndex] : null;

  useEffect(() => {
    if (selectedIncident && !urlSelectedId) {
      setSearchParams({ id: selectedIncident.incident_id }, { replace: true });
    }
  }, [selectedIncident, urlSelectedId, setSearchParams]);

  const selectIncidentByIndex = useCallback(
    (index: number) => {
      if (index >= 0 && index < filtered.length) {
        setSearchParams({ id: filtered[index].incident_id }, { replace: true });
      }
    },
    [filtered, setSearchParams]
  );

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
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
        isApproveOpen ||
        isRejectOpen ||
        isShortcutsOpen ||
        Boolean(document.querySelector('[role="dialog"], [data-radix-dialog-content], dialog[open]'))
      ) {
        return;
      }

      if (e.key === "j" || e.key === "ArrowDown") {
        e.preventDefault();
        selectIncidentByIndex(Math.min(filtered.length - 1, selectedIndex + 1));
      } else if (e.key === "k" || e.key === "ArrowUp") {
        e.preventDefault();
        selectIncidentByIndex(Math.max(0, selectedIndex - 1));
      } else if (e.key === "a") {
        e.preventDefault();
        if (selectedIncident && canAct && selectedIncident.status !== "RESOLVED") {
          setIsApproveOpen(true);
        }
      } else if (e.key === "x") {
        e.preventDefault();
        if (selectedIncident && canAct && selectedIncident.status !== "RESOLVED") {
          setIsRejectOpen(true);
        }
      } else if (e.key === "c") {
        e.preventDefault();
        if (selectedIncident) {
          navigator.clipboard.writeText(
            `${selectedIncident.failure_type} | ${selectedIncident.agent_id} | run=${selectedIncident.run_id} | ${selectedIncident.observed_value}/${selectedIncident.threshold}`
          );
        }
      } else if (e.key === "?") {
        e.preventDefault();
        setIsShortcutsOpen(true);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    filtered.length,
    selectedIndex,
    selectIncidentByIndex,
    selectedIncident,
    canAct,
    isApproveOpen,
    isRejectOpen,
    isShortcutsOpen,
  ]);

  if (isLoading && !data) return <LoadingState message="Loading incidents..." />;
  if (error) return <ErrorState title="Failed to load incidents" error={error} />;

  const openCount = incidents.filter((i) => i.status === "OPEN").length;
  const criticalCount = incidents.filter((i) => i.severity === "CRITICAL").length;
  const highCount = incidents.filter((i) => i.severity === "HIGH").length;

  return (
    <div className="flex h-[calc(100vh-3rem)] overflow-hidden bg-[var(--bg)]">
      {/* Queue Sidebar */}
      <aside className="w-72 lg:w-80 shrink-0 border-r border-[var(--border)] bg-[var(--surface-1)] flex flex-col h-full">
        <div className="p-3 border-b border-[var(--border)] space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h1 className="text-[14px] font-bold text-[var(--text)]">Incidents</h1>
              {openCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--critical-surface)] text-[var(--critical)] border border-[var(--critical-border)] text-[10px] font-mono font-bold tabular-nums">
                  {openCount}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setIsShortcutsOpen(true)}
              title="Shortcuts (?)"
              className="p-1 rounded-[var(--radius-control)] hover:bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <Kbd>?</Kbd>
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search agent, run, type..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-8 bg-[var(--surface-2)] border border-[var(--border)] rounded-[var(--radius-control)] pl-8 pr-2.5 text-[12px] text-[var(--text)] placeholder:text-[var(--faint)] focus:outline-none focus:ring-1 focus:ring-[var(--brand)]"
            />
          </div>

          <div className="flex items-center justify-between gap-1 text-[11px] font-mono">
            <div className="flex items-center p-0.5 bg-[var(--surface-2)] border border-[var(--border)] rounded-[var(--radius-control)]">
              {(["ALL", "OPEN", "RESOLVED"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={cn(
                    "px-2 py-0.5 rounded-[var(--radius-sm)] transition-colors cursor-pointer",
                    statusFilter === s
                      ? "bg-[var(--surface-3)] text-[var(--text)] font-semibold"
                      : "text-[var(--muted)] hover:text-[var(--text)]"
                  )}
                >
                  {s === "ALL" ? "All" : s === "OPEN" ? "Open" : "Done"}
                </button>
              ))}
            </div>

            <div className="flex items-center p-0.5 bg-[var(--surface-2)] border border-[var(--border)] rounded-[var(--radius-control)]">
              <button
                onClick={() => setSeverityFilter("ALL")}
                className={cn(
                  "px-1.5 py-0.5 rounded-[var(--radius-sm)] cursor-pointer",
                  severityFilter === "ALL"
                    ? "bg-[var(--surface-3)] text-[var(--text)] font-semibold"
                    : "text-[var(--muted)] hover:text-[var(--text)]"
                )}
              >
                All
              </button>
              <button
                onClick={() => setSeverityFilter("CRITICAL")}
                className={cn(
                  "px-1.5 py-0.5 rounded-[var(--radius-sm)] cursor-pointer tabular-nums",
                  severityFilter === "CRITICAL"
                    ? "bg-[var(--critical-surface)] text-[var(--critical)] font-bold"
                    : "text-[var(--muted)] hover:text-[var(--critical)]"
                )}
              >
                C·{criticalCount}
              </button>
              <button
                onClick={() => setSeverityFilter("HIGH")}
                className={cn(
                  "px-1.5 py-0.5 rounded-[var(--radius-sm)] cursor-pointer tabular-nums",
                  severityFilter === "HIGH"
                    ? "bg-[var(--warning-surface)] text-[var(--warning)] font-bold"
                    : "text-[var(--muted)] hover:text-[var(--warning)]"
                )}
              >
                H·{highCount}
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[var(--border)]">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-[12px] font-mono text-[var(--muted)]">
              No matching incidents
            </div>
          ) : (
            filtered.map((item, index) => {
              const isSelected = selectedIndex === index;
              const isCrit = item.severity === "CRITICAL" || item.severity === "HIGH";
              const isMed = item.severity === "MEDIUM";

              return (
                <button
                  type="button"
                  key={item.incident_id}
                  data-incident-item="true"
                  onClick={() => selectIncidentByIndex(index)}
                  className={cn(
                    "w-full p-3 text-left transition-colors cursor-pointer block",
                    isSelected
                      ? "bg-[var(--surface-2)] border-l-2 border-l-[var(--brand)]"
                      : "hover:bg-[var(--surface-2)]/60"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <StatusDot
                        status={isCrit ? "critical" : isMed ? "warning" : "neutral"}
                        pulse={item.status === "OPEN" && isCrit}
                      />
                      <span className="text-[12px] font-mono font-semibold text-[var(--text)] truncate">
                        {item.failure_type}
                      </span>
                    </div>
                    <Badge variant={item.status === "OPEN" ? "warning" : "ok"}>
                      {item.status}
                    </Badge>
                  </div>

                  <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono text-[var(--muted)]">
                    <span className="truncate max-w-[170px]">{item.agent_id}</span>
                    <span title={item.triggered_at}>{relativeTime(item.triggered_at)}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-3 py-2 border-t border-[var(--border)] flex items-center justify-between text-[11px] font-mono text-[var(--muted)]">
          <span className="tabular-nums">
            {filtered.length} / {total}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous page of incidents"
              disabled={skip === 0}
              onClick={() => setSkip(Math.max(0, skip - limit))}
              className="p-1 rounded-[var(--radius-control)] border border-[var(--border)] disabled:opacity-25 hover:bg-[var(--surface-2)] cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Next page of incidents"
              disabled={skip + limit >= total}
              onClick={() => setSkip(skip + limit)}
              className="p-1 rounded-[var(--radius-control)] border border-[var(--border)] disabled:opacity-25 hover:bg-[var(--surface-2)] cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Detail Pane */}
      <main className="flex-1 overflow-y-auto p-5 bg-[var(--bg)]">
        {selectedIncident ? (
          <IncidentDetailPane
            key={selectedIncident.incident_id}
            incident={selectedIncident}
            onOpenShortcuts={() => setIsShortcutsOpen(true)}
            isApproveDialogOpen={isApproveOpen}
            setIsApproveDialogOpen={setIsApproveOpen}
            isRejectDialogOpen={isRejectOpen}
            setIsRejectDialogOpen={setIsRejectOpen}
          />
        ) : (
          <div className="h-full flex items-center justify-center">
            <EmptyState
              icon={ShieldAlert}
              title="No incident selected"
              description="Pick an incident on the left or press j / k."
            />
          </div>
        )}
      </main>

      <ShortcutsDialog isOpen={isShortcutsOpen} onClose={() => setIsShortcutsOpen(false)} />
    </div>
  );
}

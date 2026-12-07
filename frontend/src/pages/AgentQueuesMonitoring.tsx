import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  Play,
  Search,
  Eye,
  X,
  RefreshCw,
  AlertTriangle,
  ArrowUpRight,
} from "lucide-react";
import { api } from "../api";
import {
  LoadingState,
  Badge,
  Button,
  StatusDot,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "../components/ui";
import { MetricsBar } from "../components/MetricsBar";
import { AgentFlowMap } from "../components/AgentFlowMap";
import { cn, relativeTime } from "../utils";
import { useRole } from "../hooks/useRole";
import type { Incident, Run } from "../types";

const STAGES = ["Ingest", "Plan", "Exec", "Gate", "Done"];

export function AgentQueuesMonitoring() {
  const queryClient = useQueryClient();
  const { isOperator, handleApiError } = useRole();
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  const {
    data: fleet = [],
    isLoading: isFleetLoading,
    refetch: refetchFleet,
  } = useQuery({
    queryKey: ["fleet"],
    queryFn: () => api.getFleet(),
    refetchInterval: 5000,
  });

  const { data: runsData, isLoading: isRunsLoading } = useQuery({
    queryKey: ["runs", 0, 50],
    queryFn: () => api.getRuns(0, 50),
    refetchInterval: 5000,
  });

  const { data: incidentsData } = useQuery({
    queryKey: ["incidents", 0, 50],
    queryFn: () => api.getIncidents(0, 50),
    refetchInterval: 5000,
  });

  const { data: selectedTimeline = [], isLoading: isTimelineLoading } = useQuery({
    queryKey: ["timeline", selectedRunId],
    queryFn: () => (selectedRunId ? api.getRunTimeline(selectedRunId) : Promise.resolve([])),
    enabled: Boolean(selectedRunId),
  });

  const resumeMutation = useMutation({
    mutationFn: (runId: string) => api.resumeRun(runId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fleet"] });
      queryClient.invalidateQueries({ queryKey: ["runs"] });
      queryClient.invalidateQueries({ queryKey: ["incidents"] });
      queryClient.invalidateQueries({ queryKey: ["incidents_badge"] });
      queryClient.invalidateQueries({ queryKey: ["timeline", selectedRunId] });
    },
    onError: handleApiError,
  });

  const mappedTasks = useMemo(() => {
    const allRuns: Run[] = runsData?.data || [];
    const allIncidents: Incident[] = incidentsData?.data || [];

    return fleet.map((agent: any) => {
      const run = allRuns.find((r) => r.run_id === agent.run_id);
      const activeIncident = allIncidents.find(
        (inc) => inc.run_id === agent.run_id && inc.status === "OPEN"
      );

      const statusLower = String(agent.status || "").toLowerCase();
      let stageIndex = 2;
      if (statusLower === "completed") stageIndex = 4;
      else if (statusLower === "paused" || statusLower === "pause_requested") stageIndex = 3;
      else if (statusLower === "failed") stageIndex = 3;

      return {
        run_id: String(agent.run_id),
        agent_id: String(agent.agent_id),
        status: String(agent.status || "running"),
        protection_mode: String(agent.protection_mode || run?.protection_mode || "ACTIVE"),
        framework: String(agent.framework || run?.framework || "LangGraph"),
        start_time: agent.start_time || run?.start_time || null,
        event_count: Number(agent.event_count ?? 0),
        stageIndex,
        totalTokens: Number(run?.total_tokens ?? agent.total_tokens ?? 0),
        totalCost: Number(run?.total_cost ?? agent.total_cost ?? 0),
        activeIncident,
      };
    });
  }, [fleet, runsData, incidentsData]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mappedTasks.filter((task) => {
      if (q) {
        const hit =
          task.agent_id.toLowerCase().includes(q) ||
          task.run_id.toLowerCase().includes(q) ||
          task.framework.toLowerCase().includes(q);
        if (!hit) return false;
      }

      const s = task.status.toLowerCase();
      if (statusFilter === "RUNNING") return ["running", "resuming", "resume_requested"].includes(s);
      if (statusFilter === "PAUSED") return ["paused", "pause_requested"].includes(s);
      if (statusFilter === "COMPLETED") return s === "completed";
      if (statusFilter === "FAILED") return s === "failed";
      return true;
    });
  }, [mappedTasks, searchQuery, statusFilter]);

  const allIncidents: Incident[] = incidentsData?.data || [];
  const openIncidents = allIncidents.filter((inc) => inc.status === "OPEN");

  // Real counts for proportional bars
  const statusCounts = useMemo(() => {
    const counts = { running: 0, paused: 0, completed: 0, failed: 0 };
    for (const t of mappedTasks) {
      const s = t.status.toLowerCase();
      if (["running", "resuming", "resume_requested"].includes(s)) counts.running += 1;
      else if (["paused", "pause_requested"].includes(s)) counts.paused += 1;
      else if (s === "completed") counts.completed += 1;
      else if (s === "failed") counts.failed += 1;
    }
    return counts;
  }, [mappedTasks]);

  const incidentCounts = useMemo(() => {
    let stuck = 0;
    let budget = 0;
    let other = 0;
    for (const inc of allIncidents) {
      if (inc.failure_type === "STUCK_LOOP") stuck += 1;
      else if (inc.failure_type === "BUDGET_EXCEEDED") budget += 1;
      else other += 1;
    }
    return { stuck, budget, other, total: allIncidents.length };
  }, [allIncidents]);

  const selectedTask = useMemo(
    () => mappedTasks.find((t) => t.run_id === selectedRunId),
    [mappedTasks, selectedRunId]
  );

  if (isFleetLoading || isRunsLoading) {
    return <LoadingState message="Loading live monitor..." />;
  }

  const totalTasks = Math.max(1, mappedTasks.length);
  const totalInc = Math.max(1, incidentCounts.total);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-[18px] font-bold text-[var(--text)] tracking-tight">Live Monitor</h1>
          <p className="text-[12px] font-mono text-[var(--muted)]">
            Active agent queues, circuit breakers, and step traces
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            refetchFleet();
            queryClient.invalidateQueries({ queryKey: ["incidents"] });
            queryClient.invalidateQueries({ queryKey: ["runs"] });
            queryClient.invalidateQueries({ queryKey: ["metrics_summary"] });
          }}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </Button>
      </div>

      {/* Real KPI Strip */}
      <MetricsBar />

      {/* Real Proportional State & Incident Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="p-4 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface-1)] space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="uppercase tracking-wider text-[var(--muted)] font-semibold">
              Queue State ({mappedTasks.length})
            </span>
            <div className="flex items-center gap-3 tabular-nums">
              <span className="text-[var(--ok)]">{statusCounts.running} run</span>
              <span className="text-[var(--warning)]">{statusCounts.paused} paused</span>
              <span className="text-[var(--muted)]">{statusCounts.completed} done</span>
              {statusCounts.failed > 0 && (
                <span className="text-[var(--critical)]">{statusCounts.failed} fail</span>
              )}
            </div>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[var(--surface-3)] overflow-hidden flex">
            {statusCounts.running > 0 && (
              <div
                className="bg-[var(--ok)] h-full"
                style={{ width: `${(statusCounts.running / totalTasks) * 100}%` }}
              />
            )}
            {statusCounts.paused > 0 && (
              <div
                className="bg-[var(--warning)] h-full"
                style={{ width: `${(statusCounts.paused / totalTasks) * 100}%` }}
              />
            )}
            {statusCounts.completed > 0 && (
              <div
                className="bg-[var(--info)] h-full"
                style={{ width: `${(statusCounts.completed / totalTasks) * 100}%` }}
              />
            )}
            {statusCounts.failed > 0 && (
              <div
                className="bg-[var(--critical)] h-full"
                style={{ width: `${(statusCounts.failed / totalTasks) * 100}%` }}
              />
            )}
          </div>
        </div>

        <div className="p-4 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface-1)] space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="uppercase tracking-wider text-[var(--muted)] font-semibold">
              Incident Breakdown ({incidentCounts.total})
            </span>
            <div className="flex items-center gap-3 tabular-nums">
              <span className="text-[var(--warning)]">{incidentCounts.stuck} Loop</span>
              <span className="text-[var(--critical)]">{incidentCounts.budget} Budget</span>
              {incidentCounts.other > 0 && (
                <span className="text-[var(--muted)]">{incidentCounts.other} Other</span>
              )}
            </div>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[var(--surface-3)] overflow-hidden flex">
            {incidentCounts.stuck > 0 && (
              <div
                className="bg-[var(--warning)] h-full"
                style={{ width: `${(incidentCounts.stuck / totalInc) * 100}%` }}
              />
            )}
            {incidentCounts.budget > 0 && (
              <div
                className="bg-[var(--critical)] h-full"
                style={{ width: `${(incidentCounts.budget / totalInc) * 100}%` }}
              />
            )}
            {incidentCounts.other > 0 && (
              <div
                className="bg-[var(--faint)] h-full"
                style={{ width: `${(incidentCounts.other / totalInc) * 100}%` }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Action-Required Strip for Open Incidents */}
      {openIncidents.length > 0 && (
        <div className="p-3.5 rounded-[var(--radius-panel)] border border-[var(--warning-border)] bg-[var(--warning-surface)] space-y-2.5">
          <div className="flex items-center justify-between text-[12px] font-mono font-semibold text-[var(--warning)]">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              {openIncidents.length} Open Breaker {openIncidents.length === 1 ? "Trip" : "Trips"}
            </span>
            <Link to="/" className="text-[11px] hover:underline">
              Open queue →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {openIncidents.slice(0, 6).map((inc) => (
              <Link
                key={inc.incident_id}
                to={`/incidents/${inc.incident_id}`}
                className="p-2.5 rounded-[var(--radius-control)] bg-[var(--surface-1)] border border-[var(--border)] hover:border-[var(--border-strong)] flex items-center justify-between gap-2 transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-[12px] font-mono font-semibold text-[var(--text)] truncate">
                    {inc.agent_id}
                  </div>
                  <div className="text-[11px] font-mono text-[var(--warning)]">
                    {inc.failure_type} · {relativeTime(inc.triggered_at)}
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[var(--muted)] shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Search + Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Filter agent, run ID, framework..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-8 pl-8 pr-3 rounded-[var(--radius-control)] bg-[var(--surface-1)] border border-[var(--border)] text-[12px] text-[var(--text)] placeholder:text-[var(--faint)] focus:outline-none focus:ring-1 focus:ring-[var(--brand)]"
          />
        </div>

        <div className="flex items-center p-0.5 bg-[var(--surface-1)] border border-[var(--border)] rounded-[var(--radius-control)] text-[11px] font-mono">
          {["ALL", "RUNNING", "PAUSED", "COMPLETED", "FAILED"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={cn(
                "px-2.5 py-1 rounded-[var(--radius-sm)] transition-colors cursor-pointer",
                statusFilter === status
                  ? "bg-[var(--surface-3)] text-[var(--text)] font-semibold"
                  : "text-[var(--muted)] hover:text-[var(--text)]"
              )}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Live Queue Table */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Agent / Run</TableHead>
            <TableHead>Pipeline Stage</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Usage</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredTasks.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="text-center py-8 text-[var(--muted)] font-mono text-[12px]">
                No matching agent runs
              </TableCell>
            </TableRow>
          ) : (
            filteredTasks.map((task) => {
              const s = task.status.toLowerCase();
              const isPaused = s === "paused" || s === "pause_requested";
              const isRunning = s === "running" || s === "resuming" || s === "resume_requested";
              const isSelected = selectedRunId === task.run_id;

              return (
                <TableRow
                  key={task.run_id}
                  onClick={() => setSelectedRunId(task.run_id)}
                  className={cn("cursor-pointer", isSelected && "bg-[var(--surface-2)]")}
                >
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-[var(--text)]">{task.agent_id}</span>
                      <span className="px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-2)] border border-[var(--border)] text-[10px] font-mono text-[var(--muted)]">
                        {task.framework}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-[var(--muted)] mt-0.5">
                      {task.run_id.slice(0, 18)} · {relativeTime(task.start_time)}
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="flex items-center gap-1 font-mono text-[10px]">
                      {STAGES.map((st, i) => {
                        const isCurrent = i === task.stageIndex;
                        const isPast = i < task.stageIndex;
                        return (
                          <span
                            key={st}
                            className={cn(
                              "px-1.5 py-0.5 rounded-[var(--radius-xs)]",
                              isCurrent && isPaused
                                ? "bg-[var(--warning-surface)] text-[var(--warning)] border border-[var(--warning-border)] font-bold"
                                : isCurrent && isRunning
                                ? "bg-[var(--ok-surface)] text-[var(--ok)] border border-[var(--ok-border)] font-bold"
                                : isPast
                                ? "bg-[var(--surface-2)] text-[var(--text)]"
                                : "text-[var(--faint)]"
                            )}
                          >
                            {st}
                          </span>
                        );
                      })}
                    </div>
                  </TableCell>

                  <TableCell>
                    <Badge
                      variant={
                        isRunning ? "ok" : isPaused ? "warning" : s === "failed" ? "critical" : "neutral"
                      }
                      dot
                    >
                      {task.status.toUpperCase()}
                    </Badge>
                  </TableCell>

                  <TableCell className="font-mono text-[12px]">
                    <div>{task.totalTokens > 0 ? `${task.totalTokens.toLocaleString()} tok` : `${task.event_count} ev`}</div>
                    <div className="text-[11px] text-[var(--muted)]">${task.totalCost.toFixed(4)}</div>
                  </TableCell>

                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      {isPaused && isOperator && (
                        <Button
                          variant="primary"
                          size="sm"
                          loading={resumeMutation.isPending}
                          onClick={() => resumeMutation.mutate(task.run_id)}
                        >
                          <Play className="w-3 h-3 fill-current" />
                          Resume
                        </Button>
                      )}
                      <Button variant="secondary" size="sm" onClick={() => setSelectedRunId(task.run_id)}>
                        <Eye className="w-3 h-3" />
                        Trace
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>

      {/* Slide-over Trace Drawer */}
      {selectedRunId && selectedTask && (
        <div className="fixed inset-y-0 right-0 w-full max-w-lg bg-[var(--surface-1)] border-l border-[var(--border-strong)] shadow-[var(--shadow-dialog)] z-50 p-5 flex flex-col justify-between overflow-y-auto animate-fade-in">
          <div className="space-y-4">
            <div className="flex items-start justify-between pb-3 border-b border-[var(--border)]">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[14px] font-bold text-[var(--text)]">
                    {selectedTask.agent_id}
                  </span>
                  <Badge variant="neutral">{selectedTask.framework}</Badge>
                </div>
                <div className="text-[11px] font-mono text-[var(--muted)] mt-0.5">{selectedTask.run_id}</div>
              </div>

              <button
                onClick={() => setSelectedRunId(null)}
                className="p-1.5 rounded-[var(--radius-control)] text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] cursor-pointer"
                aria-label="Close trace"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-[12px] font-mono">
              <div className="p-2.5 rounded-[var(--radius-control)] bg-[var(--surface-2)] border border-[var(--border)]">
                <div className="text-[10px] text-[var(--muted)]">STATE</div>
                <div className="font-semibold text-[var(--text)] uppercase mt-0.5">{selectedTask.status}</div>
              </div>
              <div className="p-2.5 rounded-[var(--radius-control)] bg-[var(--surface-2)] border border-[var(--border)]">
                <div className="text-[10px] text-[var(--muted)]">GATE</div>
                <div className="font-semibold text-[var(--ok)] mt-0.5">{selectedTask.protection_mode}</div>
              </div>
              <div className="p-2.5 rounded-[var(--radius-control)] bg-[var(--surface-2)] border border-[var(--border)]">
                <div className="text-[10px] text-[var(--muted)]">COST</div>
                <div className="font-semibold text-[var(--text)] mt-0.5">${selectedTask.totalCost.toFixed(4)}</div>
              </div>
            </div>

            {selectedTask.activeIncident && (
              <div className="p-3 rounded-[var(--radius-control)] bg-[var(--warning-surface)] border border-[var(--warning-border)] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[12px] font-mono font-bold text-[var(--warning)]">
                    {selectedTask.activeIncident.failure_type}
                  </div>
                  <div className="text-[11px] text-[var(--text)] truncate">
                    {selectedTask.activeIncident.observed_value}/{selectedTask.activeIncident.threshold} threshold exceeded
                  </div>
                </div>
                <Link
                  to={`/incidents/${selectedTask.activeIncident.incident_id}`}
                  className="px-2.5 py-1 rounded-[var(--radius-control)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] text-[11px] font-semibold shrink-0"
                >
                  Review Plan
                </Link>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono text-[var(--muted)]">
                <span className="uppercase tracking-wider">Trace ({selectedTimeline.length})</span>
                <StatusDot status={isTimelineLoading ? "warning" : "ok"} />
              </div>

              {isTimelineLoading ? (
                <div className="text-[12px] font-mono text-[var(--muted)] py-6 text-center">Loading trace...</div>
              ) : selectedTimeline.length === 0 ? (
                <div className="p-4 rounded-[var(--radius-control)] bg-[var(--surface-2)] border border-[var(--border)] text-[12px] font-mono text-[var(--muted)] text-center">
                  No timeline events
                </div>
              ) : (
                <AgentFlowMap
                  timeline={selectedTimeline}
                  compact
                  highlightTool={
                    (selectedTask.activeIncident?.evidence?.tool as string) ||
                    (selectedTask.activeIncident?.evidence?.repeated_tool as string) ||
                    undefined
                  }
                />
              )}
            </div>
          </div>

          <div className="pt-4 mt-4 border-t border-[var(--border)] flex items-center gap-2">
            <Link
              to={`/runs/${selectedTask.run_id}`}
              className="flex-1 h-8 rounded-[var(--radius-control)] bg-[var(--surface-2)] hover:bg-[var(--surface-3)] border border-[var(--border)] text-[var(--text)] text-[12px] font-medium flex items-center justify-center"
            >
              Open Full Run
            </Link>
            {selectedTask.status.toLowerCase() === "paused" && isOperator && (
              <Button
                variant="primary"
                size="md"
                loading={resumeMutation.isPending}
                onClick={() => resumeMutation.mutate(selectedTask.run_id)}
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Resume
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

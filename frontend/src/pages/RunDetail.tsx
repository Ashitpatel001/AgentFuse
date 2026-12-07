import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, Link } from "react-router-dom";
import { api } from "../api";
import { LoadingState, ErrorState, Badge, Button, StatusDot } from "../components/ui";
import { AgentFlowMap } from "../components/AgentFlowMap";
import { relativeTime } from "../utils";
import { Play, ArrowLeft, ExternalLink } from "lucide-react";
import { useRole } from "../hooks/useRole";

export function RunDetail() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { isOperator, handleApiError } = useRole();

  const { data: run, isLoading: runLoading, error: runError } = useQuery({
    queryKey: ["run", id],
    queryFn: () => api.getRun(id!),
    enabled: Boolean(id),
    refetchInterval: 5000,
  });

  const { data: timeline = [], isLoading: timelineLoading, error: timelineError } = useQuery({
    queryKey: ["timeline", id],
    queryFn: () => api.getRunTimeline(id!),
    enabled: Boolean(id),
    refetchInterval: 5000,
  });

  const resumeMutation = useMutation({
    mutationFn: () => api.resumeRun(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["run", id] });
      queryClient.invalidateQueries({ queryKey: ["timeline", id] });
      queryClient.invalidateQueries({ queryKey: ["runs"] });
      queryClient.invalidateQueries({ queryKey: ["fleet"] });
    },
    onError: handleApiError,
  });

  if (runLoading || timelineLoading) return <LoadingState message="Loading run..." />;
  if (runError) return <ErrorState title="Failed to load run" error={runError} />;
  if (timelineError) return <ErrorState title="Failed to load timeline" error={timelineError} />;

  const statusLower = (run?.status || "").toLowerCase();
  const isPaused = statusLower === "paused" || statusLower === "pause_requested";

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <Link
          to="/runs"
          className="inline-flex items-center gap-1.5 text-[12px] font-mono text-[var(--muted)] hover:text-[var(--text)]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Runs
        </Link>
      </div>

      {/* Run Header */}
      <div className="p-4 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface-1)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-[16px] font-bold font-mono text-[var(--text)]">{run?.agent_id}</h1>
            <Badge
              variant={
                statusLower === "running"
                  ? "ok"
                  : statusLower === "failed"
                  ? "critical"
                  : statusLower === "completed"
                  ? "neutral"
                  : "warning"
              }
              dot
            >
              {run?.status?.toUpperCase()}
            </Badge>
          </div>
          <div className="text-[12px] font-mono text-[var(--muted)]">{run?.run_id}</div>
        </div>

        {isPaused && isOperator && (
          <Button variant="primary" size="sm" loading={resumeMutation.isPending} onClick={() => resumeMutation.mutate()}>
            <Play className="w-3.5 h-3.5 fill-current" />
            Resume Run
          </Button>
        )}
      </div>

      {/* Compact Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[12px] font-mono">
        <div className="p-3 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface-1)]">
          <div className="text-[11px] text-[var(--muted)]">Framework</div>
          <div className="text-[14px] font-semibold text-[var(--text)] capitalize mt-0.5">{run?.framework}</div>
        </div>
        <div className="p-3 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface-1)]">
          <div className="text-[11px] text-[var(--muted)]">Protection</div>
          <div className="text-[14px] font-semibold text-[var(--text)] mt-0.5">{run?.protection_mode}</div>
        </div>
        <div className="p-3 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface-1)]">
          <div className="text-[11px] text-[var(--muted)]">Spend</div>
          <div className="text-[14px] font-semibold text-[var(--text)] tabular-nums mt-0.5">
            ${(run?.total_cost ?? 0).toFixed(4)}
          </div>
        </div>
        <div className="p-3 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface-1)]">
          <div className="text-[11px] text-[var(--muted)]">Started</div>
          <div className="text-[14px] font-semibold text-[var(--text)] mt-0.5" title={run?.start_time}>
            {run?.start_time ? relativeTime(run.start_time) : "—"}
          </div>
        </div>
      </div>

      {/* Visual Execution Flow Map */}
      <div className="p-4 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface-1)]">
        <AgentFlowMap timeline={timeline} />
      </div>

      {/* Chronological Event Log */}
      <div className="p-4 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface-1)] space-y-3">
        <div className="flex items-center justify-between text-[12px] font-mono text-[var(--muted)]">
          <span className="uppercase tracking-wider font-semibold">Step Log ({timeline.length})</span>
        </div>

        {timeline.length === 0 ? (
          <div className="py-6 text-center text-[12px] font-mono text-[var(--muted)]">No timeline entries</div>
        ) : (
          <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--surface-2)]">
            {timeline.map((entry, idx) => {
              const d = entry.data as Record<string, any>;
              const isEvent = entry.type === "event";
              const isIncident = entry.type === "incident";

              return (
                <div key={idx} className="px-3 py-2 flex items-center justify-between gap-3 text-[12px]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <StatusDot status={isIncident ? "critical" : isEvent ? "info" : "warning"} />
                    {isEvent && (
                      <div className="font-mono truncate">
                        <span className="text-[var(--text)] font-medium">{String(d.event_type)}</span>
                        {d.tool && <span className="text-[var(--muted)]"> · {String(d.tool)}</span>}
                        <span className="text-[var(--faint)]"> #{String(d.sequence_number)}</span>
                      </div>
                    )}
                    {isIncident && (
                      <div className="flex items-center gap-2 font-mono">
                        <Badge variant="critical" dot>
                          {String(d.failure_type)}
                        </Badge>
                        <Link
                          to={`/incidents/${String(d.incident_id)}`}
                          className="text-[var(--info)] hover:underline inline-flex items-center gap-1 text-[11px]"
                        >
                          Open incident
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                    )}
                    {!isEvent && !isIncident && (
                      <div className="flex items-center gap-2 font-mono truncate">
                        <span className="text-[var(--text)] font-medium">{String(d.action)}</span>
                        <Badge
                          variant={
                            d.result === "SUCCESS" ? "ok" : d.result === "FAILURE" ? "critical" : "neutral"
                          }
                        >
                          {String(d.result)}
                        </Badge>
                        {d.actor_id && <span className="text-[var(--muted)]">{String(d.actor_id)}</span>}
                      </div>
                    )}
                  </div>

                  <span className="font-mono text-[11px] text-[var(--muted)] shrink-0" title={entry.timestamp}>
                    {relativeTime(entry.timestamp)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

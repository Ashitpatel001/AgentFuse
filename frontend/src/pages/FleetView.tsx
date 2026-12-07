import { useState, useEffect, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../api";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Badge,
  StatusDot,
  Button,
  CodeBlock,
  LoadingState,
  ErrorState,
} from "../components/ui";
import { MetricsBar } from "../components/MetricsBar";
import { relativeTime, cn } from "../utils";
import { Server, Copy, Check, Play, ExternalLink, Network, List } from "lucide-react";
import { useRole } from "../hooks/useRole";

interface FleetAgent {
  agent_id: string;
  run_id: string;
  status: string;
  start_time: string | null;
  end_time: string | null;
  protection_mode?: string;
  event_count?: number;
  framework?: string;
  total_cost?: number;
}

export function FleetView() {
  const queryClient = useQueryClient();
  const { isOperator, handleApiError } = useRole();
  const [viewMode, setViewMode] = useState<"topology" | "table">("topology");
  const [flashingAgents, setFlashingAgents] = useState<Record<string, boolean>>({});
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const { data: fleet = [], isLoading: fleetLoading, error: fleetError } = useQuery<FleetAgent[]>({
    queryKey: ["fleet"],
    queryFn: () => api.getFleet(),
    refetchInterval: 5000,
  });

  const resumeMutation = useMutation({
    mutationFn: (runId: string) => api.resumeRun(runId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["fleet"] });
      queryClient.invalidateQueries({ queryKey: ["runs"] });
      queryClient.invalidateQueries({ queryKey: ["incidents"] });
    },
    onError: handleApiError,
  });

  const { data: lastSseEvent } = useQuery<{
    event: string;
    data: Record<string, unknown>;
    timestamp: number;
  } | null>({
    queryKey: ["sse_last_event"],
    queryFn: () => null,
    enabled: false,
  });

  useEffect(() => {
    if (lastSseEvent?.data) {
      const agentId = (lastSseEvent.data.agent_id as string) || "";
      const runId = (lastSseEvent.data.run_id as string) || "";
      const matched = fleet.find((a) => a.agent_id === agentId || a.run_id === runId);
      if (matched) {
        setFlashingAgents((prev) => ({ ...prev, [matched.agent_id]: true }));
        const t = setTimeout(() => {
          setFlashingAgents((prev) => {
            const next = { ...prev };
            delete next[matched.agent_id];
            return next;
          });
        }, 600);
        return () => clearTimeout(t);
      }
    }
  }, [lastSseEvent, fleet]);

  const groupedByFramework = useMemo(() => {
    const map: Record<string, FleetAgent[]> = {};
    for (const agent of fleet) {
      const fw = agent.framework || "custom";
      if (!map[fw]) map[fw] = [];
      map[fw].push(agent);
    }
    return Object.entries(map);
  }, [fleet]);

  const setupSnippet = `from agentfuse import AgentFuse, LangGraphAdapter
fuse = AgentFuse(adapter=LangGraphAdapter(agent_id="my-agent"))
builder.add_node("safety_gate", fuse.safety_gate)`;

  const handleCopySetup = () => {
    navigator.clipboard.writeText(setupSnippet);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2000);
  };

  if (fleetLoading && !fleet.length) return <LoadingState message="Loading fleet..." />;
  if (fleetError) return <ErrorState title="Failed to load fleet" error={fleetError} />;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[18px] font-bold text-[var(--text)] tracking-tight">Fleet Topology</h1>
          <p className="text-[12px] font-mono text-[var(--muted)]">
            Live agent map by framework and safety gate status
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-0.5 bg-[var(--surface-1)] border border-[var(--border)] rounded-[var(--radius-control)] font-mono text-[11px]">
            <button
              type="button"
              onClick={() => setViewMode("topology")}
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-sm)] cursor-pointer",
                viewMode === "topology"
                  ? "bg-[var(--surface-3)] text-[var(--text)] font-semibold"
                  : "text-[var(--muted)] hover:text-[var(--text)]"
              )}
            >
              <Network className="w-3.5 h-3.5" />
              Map
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-sm)] cursor-pointer",
                viewMode === "table"
                  ? "bg-[var(--surface-3)] text-[var(--text)] font-semibold"
                  : "text-[var(--muted)] hover:text-[var(--text)]"
              )}
            >
              <List className="w-3.5 h-3.5" />
              Table
            </button>
          </div>

          <div className="flex items-center gap-2 px-2.5 py-1 rounded-[var(--radius-control)] bg-[var(--surface-1)] border border-[var(--border)] text-[11px] font-mono">
            <StatusDot status="ok" pulse />
            <span className="text-[var(--text)] font-semibold tabular-nums">{fleet.length} Agents</span>
          </div>
        </div>
      </div>

      <MetricsBar />

      {fleet.length === 0 ? (
        <div className="p-8 border border-[var(--border)] rounded-[var(--radius-panel)] bg-[var(--surface-1)] text-center max-w-xl mx-auto space-y-4">
          <div className="w-10 h-10 mx-auto rounded-[var(--radius-control)] bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center text-[var(--muted)]">
            <Server className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-[15px] font-bold text-[var(--text)]">No active agents</h2>
            <p className="text-[12px] text-[var(--muted)]">Add the safety gate snippet to start streaming telemetry.</p>
          </div>
          <div className="text-left">
            <CodeBlock code={setupSnippet} language="python" />
          </div>
          <Button variant="primary" size="sm" onClick={handleCopySetup}>
            {copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedPrompt ? "Copied" : "Copy Snippet"}
          </Button>
        </div>
      ) : viewMode === "topology" ? (
        <div className="space-y-4">
          {groupedByFramework.map(([framework, agents]) => (
            <div
              key={framework}
              className="p-4 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface-1)] space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-mono text-[12px]">
                  <span className="px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-2)] border border-[var(--border)] font-semibold text-[var(--text)] uppercase">
                    {framework}
                  </span>
                  <span className="text-[var(--muted)]">{agents.length} agents</span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 bg-dot-grid p-3 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--bg)]">
                {agents.map((agent) => {
                  const statusLower = agent.status.toLowerCase();
                  const isRunning = ["running", "resuming", "resume_requested"].includes(statusLower);
                  const isPaused = ["paused", "pause_requested"].includes(statusLower);
                  const isFailed = statusLower === "failed";
                  const statusVariant = isRunning ? "ok" : isPaused ? "warning" : isFailed ? "critical" : "neutral";
                  const spend = typeof agent.total_cost === "number" ? agent.total_cost : 0;
                  const protection = (agent.protection_mode || "ACTIVE").toUpperCase();
                  const isFlashing = Boolean(flashingAgents[agent.agent_id]);

                  return (
                    <div
                      key={agent.agent_id}
                      className={cn(
                        "p-3.5 rounded-[var(--radius-panel)] border bg-[var(--surface-1)] space-y-3 font-mono transition-colors",
                        isPaused
                          ? "border-[var(--warning-border)]"
                          : isFailed
                          ? "border-[var(--critical-border)]"
                          : "border-[var(--border)]",
                        isFlashing && "row-sse-flash"
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[13px] font-bold text-[var(--text)] truncate">{agent.agent_id}</div>
                          <div className="text-[11px] text-[var(--muted)] mt-0.5">
                            {agent.event_count ?? 0} events · ${spend.toFixed(4)}
                          </div>
                        </div>
                        <Badge variant={statusVariant} dot>
                          {agent.status.toUpperCase()}
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-[var(--border)] text-[11px]">
                        <span className="text-[var(--muted)]">
                          Gate: <strong className="text-[var(--text)]">{protection}</strong>
                        </span>

                        <div className="flex items-center gap-1.5">
                          {isPaused && isOperator && (
                            <Button
                              variant="primary"
                              size="sm"
                              loading={resumeMutation.isPending}
                              onClick={() => resumeMutation.mutate(agent.run_id)}
                            >
                              <Play className="w-3 h-3 fill-current" />
                              Resume
                            </Button>
                          )}
                          <Link
                            to={`/runs/${agent.run_id}`}
                            className="px-2 py-1 rounded-[var(--radius-sm)] bg-[var(--surface-2)] border border-[var(--border)] text-[var(--info)] hover:border-[var(--border-strong)] inline-flex items-center gap-1"
                          >
                            Map
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Agent</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Gate</TableHead>
              <TableHead>Framework</TableHead>
              <TableHead>Run</TableHead>
              <TableHead>Last Event</TableHead>
              <TableHead className="text-right">Spend</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {fleet.map((agent) => {
              const isFlashing = Boolean(flashingAgents[agent.agent_id]);
              const framework = agent.framework || "LangGraph";
              const spend = typeof agent.total_cost === "number" ? agent.total_cost : 0;
              const lastEventTime = agent.end_time || agent.start_time;
              const statusLower = agent.status.toLowerCase();
              const isRunning = ["running", "resuming", "resume_requested"].includes(statusLower);
              const isPaused = ["paused", "pause_requested"].includes(statusLower);
              const isFailed = statusLower === "failed";
              const statusVariant = isRunning ? "ok" : isPaused ? "warning" : isFailed ? "critical" : "neutral";
              const protection = (agent.protection_mode || "ACTIVE").toUpperCase();

              return (
                <TableRow key={agent.agent_id} className={cn(isFlashing && "row-sse-flash")}>
                  <TableCell className="font-mono font-semibold text-[var(--text)]">{agent.agent_id}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5 font-mono text-[11px]">
                      <StatusDot status={statusVariant} pulse={isRunning} />
                      <span className="uppercase">{agent.status}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={protection === "ACTIVE" ? "ok" : protection === "DEGRADED" ? "warning" : "neutral"}>
                      {protection}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-[12px] text-[var(--muted)]">{framework}</TableCell>
                  <TableCell className="font-mono text-[12px]">
                    <Link
                      to={`/runs/${agent.run_id}`}
                      className="text-[var(--info)] hover:underline inline-flex items-center gap-1"
                    >
                      {agent.run_id.slice(0, 10)}
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </TableCell>
                  <TableCell className="font-mono text-[12px] text-[var(--muted)]">
                    {lastEventTime ? relativeTime(lastEventTime) : "—"}
                  </TableCell>
                  <TableCell className="text-right font-mono text-[12px] tabular-nums">
                    ${spend.toFixed(4)}
                  </TableCell>
                  <TableCell className="text-right">
                    {isPaused && isOperator ? (
                      <Button
                        variant="primary"
                        size="sm"
                        loading={resumeMutation.isPending}
                        onClick={() => resumeMutation.mutate(agent.run_id)}
                      >
                        <Play className="w-3 h-3 fill-current" />
                        Resume
                      </Button>
                    ) : (
                      <Link
                        to={`/runs/${agent.run_id}`}
                        className="text-[11px] font-mono text-[var(--muted)] hover:text-[var(--text)]"
                      >
                        Map
                      </Link>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../api";
import {
  Badge,
  Button,
  LoadingState,
  ErrorState,
  EmptyState,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "../components/ui";
import { relativeTime, cn } from "../utils";
import { ListTree, ChevronLeft, ChevronRight, Search, Play, ExternalLink } from "lucide-react";
import { useRole } from "../hooks/useRole";

function RunStatusBadge({ status }: { status: string }) {
  const map: Record<string, { variant: "amber" | "green" | "accent" | "neutral" | "red"; label: string }> = {
    paused: { variant: "amber", label: "PAUSED" },
    running: { variant: "green", label: "RUNNING" },
    pause_requested: { variant: "amber", label: "PAUSING" },
    resume_requested: { variant: "accent", label: "RESUMING" },
    completed: { variant: "neutral", label: "COMPLETED" },
    failed: { variant: "red", label: "FAILED" },
  };
  const entry = map[status] || { variant: "neutral" as const, label: status.toUpperCase() };
  return (
    <Badge variant={entry.variant} dot>
      {entry.label}
    </Badge>
  );
}

export function RunsList() {
  const queryClient = useQueryClient();
  const { isOperator, handleApiError } = useRole();
  const [skip, setSkip] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const limit = 50;

  const { data, isLoading, error } = useQuery({
    queryKey: ["runs", skip, limit],
    queryFn: () => api.getRuns(skip, limit),
    refetchOnWindowFocus: false,
    refetchInterval: 5000,
  });

  const resumeMutation = useMutation({
    mutationFn: (runId: string) => api.resumeRun(runId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["runs"] });
      queryClient.invalidateQueries({ queryKey: ["fleet"] });
      queryClient.invalidateQueries({ queryKey: ["incidents"] });
    },
    onError: handleApiError,
  });

  const filtered = useMemo(() => {
    const runs = data?.data || [];
    const q = searchQuery.trim().toLowerCase();
    return runs.filter((r) => {
      if (q) {
        const hit =
          r.run_id.toLowerCase().includes(q) ||
          r.agent_id.toLowerCase().includes(q) ||
          r.framework.toLowerCase().includes(q);
        if (!hit) return false;
      }
      const s = r.status.toLowerCase();
      if (statusFilter === "RUNNING") return ["running", "resuming", "resume_requested"].includes(s);
      if (statusFilter === "PAUSED") return ["paused", "pause_requested"].includes(s);
      if (statusFilter === "COMPLETED") return s === "completed";
      if (statusFilter === "FAILED") return s === "failed";
      return true;
    });
  }, [data, searchQuery, statusFilter]);

  if (isLoading) return <LoadingState message="Loading runs..." />;
  if (error) return <ErrorState title="Failed to load runs" error={error} />;

  const total = data?.total || 0;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-5 animate-fade-in">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-[18px] font-bold text-[var(--text)] tracking-tight">Runs</h1>
          <p className="text-[12px] font-mono text-[var(--muted)]">Execution history and quick controls</p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-[var(--muted)] tabular-nums">
            {total > 0 ? `${skip + 1}–${Math.min(skip + limit, total)} / ${total}` : "0"}
          </span>
          <button
            disabled={skip === 0}
            onClick={() => setSkip(Math.max(0, skip - limit))}
            className="p-1.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-1)] text-[var(--muted)] hover:text-[var(--text)] disabled:opacity-25 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            disabled={skip + limit >= total}
            onClick={() => setSkip(skip + limit)}
            className="p-1.5 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-1)] text-[var(--muted)] hover:text-[var(--text)] disabled:opacity-25 cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Filter run ID, agent, framework..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-8 pl-8 pr-3 rounded-[var(--radius-control)] bg-[var(--surface-1)] border border-[var(--border)] text-[12px] text-[var(--text)] placeholder:text-[var(--faint)] focus:outline-none focus:ring-1 focus:ring-[var(--brand)]"
          />
        </div>

        <div className="flex items-center p-0.5 bg-[var(--surface-1)] border border-[var(--border)] rounded-[var(--radius-control)] text-[11px] font-mono">
          {["ALL", "RUNNING", "PAUSED", "COMPLETED", "FAILED"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={cn(
                "px-2.5 py-1 rounded-[var(--radius-sm)] transition-colors cursor-pointer",
                statusFilter === st
                  ? "bg-[var(--surface-3)] text-[var(--text)] font-semibold"
                  : "text-[var(--muted)] hover:text-[var(--text)]"
              )}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No runs" description="No agent runs match this filter." icon={ListTree} />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Run ID</TableHead>
              <TableHead>Agent</TableHead>
              <TableHead>Framework</TableHead>
              <TableHead>Gate</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Cost</TableHead>
              <TableHead className="text-right">Started</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((run) => {
              const isPaused = ["paused", "pause_requested"].includes(run.status.toLowerCase());
              return (
                <TableRow key={run.run_id}>
                  <TableCell className="font-mono">
                    <Link
                      to={`/runs/${run.run_id}`}
                      className="text-[var(--info)] hover:underline inline-flex items-center gap-1 font-medium"
                    >
                      {run.run_id.slice(0, 14)}
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </TableCell>
                  <TableCell className="font-mono font-medium text-[var(--text)]">{run.agent_id}</TableCell>
                  <TableCell className="font-mono text-[12px] text-[var(--muted)] capitalize">{run.framework}</TableCell>
                  <TableCell>
                    <Badge variant={run.protection_mode === "ACTIVE" ? "ok" : "neutral"}>
                      {run.protection_mode}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <RunStatusBadge status={run.status} />
                  </TableCell>
                  <TableCell className="text-right font-mono text-[12px] tabular-nums">
                    {typeof run.total_cost === "number" ? `$${run.total_cost.toFixed(4)}` : "$0.0000"}
                  </TableCell>
                  <TableCell className="text-right font-mono text-[11px] text-[var(--muted)]" title={run.start_time}>
                    {relativeTime(run.start_time)}
                  </TableCell>
                  <TableCell className="text-right">
                    {isPaused && isOperator ? (
                      <Button
                        variant="primary"
                        size="sm"
                        loading={resumeMutation.isPending}
                        onClick={() => resumeMutation.mutate(run.run_id)}
                      >
                        <Play className="w-3 h-3 fill-current" />
                        Resume
                      </Button>
                    ) : (
                      <Link
                        to={`/runs/${run.run_id}`}
                        className="text-[11px] font-mono text-[var(--muted)] hover:text-[var(--text)]"
                      >
                        Trace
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

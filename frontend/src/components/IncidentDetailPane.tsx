import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Copy,
  Check,
  AlertTriangle,
  ExternalLink,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import type { Incident, TimelineEntry } from "../types";
import { api } from "../api";
import {
  Badge,
  Button,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  Skeleton,
} from "./ui";
import { AgentFlowMap } from "./AgentFlowMap";
import { relativeTime, cn } from "../utils";
import { useRole } from "../hooks/useRole";

interface IncidentDetailPaneProps {
  incident: Incident;
  onOpenShortcuts?: () => void;
  isApproveDialogOpen?: boolean;
  setIsApproveDialogOpen?: (open: boolean) => void;
  isRejectDialogOpen?: boolean;
  setIsRejectDialogOpen?: (open: boolean) => void;
}

export function IncidentDetailPane({
  incident,
  isApproveDialogOpen: externalApproveOpen,
  setIsApproveDialogOpen: setExternalApproveOpen,
  isRejectDialogOpen: externalRejectOpen,
  setIsRejectDialogOpen: setExternalRejectOpen,
}: IncidentDetailPaneProps) {
  const queryClient = useQueryClient();
  const { role, isOperator, handleApiError } = useRole();

  const [internalApproveOpen, setInternalApproveOpen] = useState(false);
  const [internalRejectOpen, setInternalRejectOpen] = useState(false);

  const isApproveOpen = externalApproveOpen ?? internalApproveOpen;
  const setIsApproveOpen = setExternalApproveOpen ?? setInternalApproveOpen;
  const isRejectOpen = externalRejectOpen ?? internalRejectOpen;
  const setIsRejectOpen = setExternalRejectOpen ?? setInternalRejectOpen;

  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyValue = (label: string, val: string) => {
    navigator.clipboard.writeText(val);
    setCopiedKey(label);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const { data: run } = useQuery({
    queryKey: ["run", incident.run_id],
    queryFn: () => api.getRun(incident.run_id),
    enabled: Boolean(incident.run_id),
  });

  const { data: timeline = [], isLoading: timelineLoading } = useQuery<TimelineEntry[]>({
    queryKey: ["timeline", incident.run_id],
    queryFn: () => api.getRunTimeline(incident.run_id),
    enabled: Boolean(incident.run_id),
  });

  const { data: plan, isLoading: planLoading } = useQuery({
    queryKey: ["plan", incident.incident_id],
    queryFn: () => api.getPlan(incident.incident_id),
    enabled: Boolean(incident.incident_id),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["incidents"] });
    queryClient.invalidateQueries({ queryKey: ["incidents_badge"] });
    queryClient.invalidateQueries({ queryKey: ["incident", incident.incident_id] });
    queryClient.invalidateQueries({ queryKey: ["plan", incident.incident_id] });
    queryClient.invalidateQueries({ queryKey: ["timeline", incident.run_id] });
    queryClient.invalidateQueries({ queryKey: ["runs"] });
    queryClient.invalidateQueries({ queryKey: ["fleet"] });
  };

  const approveMutation = useMutation({
    mutationFn: () => api.approvePlan(incident.incident_id),
    onSuccess: () => {
      invalidateAll();
      setIsApproveOpen(false);
    },
    onError: handleApiError,
  });

  const rejectMutation = useMutation({
    mutationFn: () => api.rejectPlan(incident.incident_id),
    onSuccess: () => {
      invalidateAll();
      setIsRejectOpen(false);
    },
    onError: handleApiError,
  });

  const isRoleResolved = role !== "UNKNOWN";
  const canPerformActions = isRoleResolved && isOperator;
  const isViewer = role === "VIEWER";
  const actionsDisabled =
    !canPerformActions ||
    approveMutation.isPending ||
    rejectMutation.isPending ||
    incident.status === "RESOLVED";

  const isAutoGen = useMemo(() => {
    const fw = (run?.framework || (incident.evidence?.framework as string) || "").toLowerCase();
    const agent = (incident.agent_id || "").toLowerCase();
    return fw.includes("autogen") || agent.includes("autogen");
  }, [run?.framework, incident.evidence?.framework, incident.agent_id]);

  const auditEntries = useMemo(
    () =>
      (timeline || [])
        .filter((t) => t.type === "audit" && t.data)
        .map((t) => t.data as Record<string, any>),
    [timeline]
  );

  const spendAtPause = useMemo(() => {
    if (typeof run?.total_cost === "number") return run.total_cost;
    if (incident.failure_type === "BUDGET_EXCEEDED" && typeof incident.observed_value === "number") {
      return incident.observed_value;
    }
    return (timeline || [])
      .filter((t) => t.type === "event" && typeof (t.data as Record<string, any>)?.cost === "number")
      .reduce((acc, t) => acc + ((t.data as Record<string, any>).cost as number), 0);
  }, [run?.total_cost, incident.failure_type, incident.observed_value, timeline]);

  const tokensAtPause = useMemo(() => {
    if (typeof run?.total_tokens === "number") return run.total_tokens;
    return (timeline || [])
      .filter((t) => t.type === "event" && typeof (t.data as Record<string, any>)?.tokens?.total === "number")
      .reduce((acc, t) => acc + ((t.data as Record<string, any>).tokens.total as number), 0);
  }, [run?.total_tokens, timeline]);

  const trustSummary = useMemo(() => {
    const actions = plan?.pattern_trust?.actions || [];
    const primary = plan?.proposed_actions?.[0]?.action_type;
    const matched = actions.find((a: any) => a.action === primary) || actions[0];
    if (matched && typeof matched.attempted === "number" && matched.attempted > 0) {
      return `${matched.verified_success}/${matched.attempted} verified`;
    }
    return "No prior runs";
  }, [plan?.pattern_trust, plan?.proposed_actions]);

  const evidence = incident.evidence || {};
  const toolName =
    (evidence.tool as string) ||
    (evidence.repeated_tool as string) ||
    (evidence.tool_name as string) ||
    "";
  const rawArgsHash = (evidence.arguments_hash as string) || (evidence.args_hash as string) || "";
  const rawRespHash = (evidence.response_hash as string) || (evidence.resp_hash as string) || "";

  const observed = typeof incident.observed_value === "number" ? incident.observed_value : Number(evidence.repetitions || 0);
  const threshold = typeof incident.threshold === "number" ? incident.threshold : Number(evidence.threshold || 4);

  const severityVariant =
    incident.severity === "CRITICAL" || incident.severity === "HIGH"
      ? "critical"
      : incident.severity === "MEDIUM"
      ? "warning"
      : "neutral";

  const budgetPct = Math.min(100, Math.round((spendAtPause / Math.max(0.0001, threshold || 1)) * 100));

  return (
    <div className="space-y-4 max-w-5xl mx-auto pb-8">
      {/* Top Action Header */}
      <div className="p-4 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface-1)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={severityVariant} dot>
              {incident.severity}
            </Badge>
            <h1 className="text-[16px] font-bold text-[var(--text)] tracking-tight font-mono">
              {incident.failure_type}
            </h1>
            <Badge variant={incident.status === "OPEN" ? "warning" : "ok"} dot>
              {incident.status}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-[12px] font-mono text-[var(--muted)]">
            <span className="text-[var(--text)] font-medium">{incident.agent_id}</span>
            <span>·</span>
            <Link
              to={`/runs/${incident.run_id}`}
              className="text-[var(--info)] hover:underline inline-flex items-center gap-1"
            >
              {incident.run_id.slice(0, 14)}
              <ExternalLink className="w-3 h-3" />
            </Link>
            <button
              type="button"
              onClick={() => copyValue("run", incident.run_id)}
              title="Copy Run ID"
              className="text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
            >
              {copiedKey === "run" ? <Check className="w-3 h-3 text-[var(--ok)]" /> : <Copy className="w-3 h-3" />}
            </button>
            <span>·</span>
            <span title={incident.triggered_at}>{relativeTime(incident.triggered_at)}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {incident.status === "RESOLVED" ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--radius-control)] bg-[var(--ok-surface)] border border-[var(--ok-border)] text-[12px] font-mono text-[var(--ok)]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Resolved
            </span>
          ) : isViewer ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="flex items-center gap-2">
                  <Button variant="primary" size="sm" disabled>
                    Approve & Resume
                  </Button>
                  <Button variant="danger" size="sm" disabled>
                    Reject
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent>Viewer role is read-only</TooltipContent>
            </Tooltip>
          ) : (
            <>
              <Button
                variant="primary"
                size="sm"
                disabled={actionsDisabled}
                loading={approveMutation.isPending}
                onClick={() => setIsApproveOpen(true)}
                title="Approve recovery (a)"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Approve & Resume
              </Button>
              <Button
                variant="danger"
                size="sm"
                disabled={actionsDisabled}
                loading={rejectMutation.isPending}
                onClick={() => setIsRejectOpen(true)}
                title="Reject recovery (x)"
              >
                <XCircle className="w-3.5 h-3.5" />
                Reject
              </Button>
            </>
          )}

          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              copyValue(
                "ctx",
                `${incident.failure_type} | agent=${incident.agent_id} | run=${incident.run_id} | observed=${observed} | threshold=${threshold}`
              )
            }
            title="Copy summary (c)"
          >
            {copiedKey === "ctx" ? <Check className="w-3.5 h-3.5 text-[var(--ok)]" /> : <Copy className="w-3.5 h-3.5" />}
          </Button>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface-1)]">
          <div className="text-[11px] font-mono text-[var(--muted)]">Observed / Limit</div>
          <div className="text-[18px] font-bold font-mono text-[var(--critical)] tabular-nums mt-0.5">
            {incident.failure_type === "BUDGET_EXCEEDED"
              ? `$${spendAtPause.toFixed(2)} / $${Number(threshold).toFixed(2)}`
              : `${observed} / ${threshold}`}
          </div>
        </div>
        <div className="p-3 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface-1)]">
          <div className="text-[11px] font-mono text-[var(--muted)]">Spend at Pause</div>
          <div className="text-[18px] font-bold font-mono text-[var(--text)] tabular-nums mt-0.5">
            ${spendAtPause.toFixed(4)}
          </div>
        </div>
        <div className="p-3 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface-1)]">
          <div className="text-[11px] font-mono text-[var(--muted)]">Tokens</div>
          <div className="text-[18px] font-bold font-mono text-[var(--text)] tabular-nums mt-0.5">
            {tokensAtPause > 0 ? tokensAtPause.toLocaleString() : "—"}
          </div>
        </div>
        <div className="p-3 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface-1)]">
          <div className="text-[11px] font-mono text-[var(--muted)]">Run State</div>
          <div className="text-[18px] font-bold font-mono text-[var(--text)] uppercase mt-0.5">
            {run?.status || incident.run_status || "paused"}
          </div>
        </div>
      </div>

      {/* Visual Trip Evidence */}
      {incident.failure_type === "STUCK_LOOP" && (
        <div className="p-3.5 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface-1)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {toolName && (
              <span className="px-2 py-0.5 rounded-[var(--radius-sm)] bg-[var(--surface-2)] border border-[var(--border)] font-mono text-[12px] font-semibold text-[var(--text)]">
                {toolName}
              </span>
            )}
            <div className="flex items-center gap-1" title={`${observed} of ${threshold} repetitions`}>
              {Array.from({ length: Math.min(12, Math.max(observed, threshold, 4)) }).map((_, i) => (
                <span
                  key={i}
                  className={cn(
                    "w-2.5 h-2.5 rounded-full",
                    i < observed ? "bg-[var(--critical)]" : "bg-[var(--surface-3)] border border-[var(--border-strong)]"
                  )}
                />
              ))}
              <span className="ml-1.5 text-[11px] font-mono text-[var(--muted)] tabular-nums">
                {observed}/{threshold}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] font-mono">
            {rawArgsHash && (
              <button
                type="button"
                onClick={() => copyValue("args", rawArgsHash)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--surface-2)] border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              >
                args:{rawArgsHash.slice(0, 8)}
                {copiedKey === "args" ? <Check className="w-3 h-3 text-[var(--ok)]" /> : <Copy className="w-3 h-3" />}
              </button>
            )}
            {rawRespHash && (
              <button
                type="button"
                onClick={() => copyValue("resp", rawRespHash)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--surface-2)] border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              >
                resp:{rawRespHash.slice(0, 8)}
                {copiedKey === "resp" ? <Check className="w-3 h-3 text-[var(--ok)]" /> : <Copy className="w-3 h-3" />}
              </button>
            )}
          </div>
        </div>
      )}

      {incident.failure_type === "BUDGET_EXCEEDED" && (
        <div className="p-3.5 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface-1)] space-y-2">
          <div className="flex items-center justify-between text-[12px] font-mono">
            <span className="text-[var(--muted)]">Budget ceiling</span>
            <span className="text-[var(--critical)] font-semibold tabular-nums">{budgetPct}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-[var(--surface-3)] overflow-hidden">
            <div className="h-full bg-[var(--critical)]" style={{ width: `${budgetPct}%` }} />
          </div>
        </div>
      )}

      {/* Visual Agent Execution Map */}
      <section className="p-4 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface-1)]">
        {timelineLoading ? (
          <Skeleton className="h-28 w-full" />
        ) : (
          <AgentFlowMap timeline={timeline} compact highlightTool={toolName || undefined} />
        )}
      </section>

      {/* Side-by-Side Plan & Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="p-4 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface-1)] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[12px] font-mono font-semibold uppercase tracking-wider text-[var(--muted)]">
              Recovery Plan
            </h2>
            {plan && (
              <Badge
                variant={
                  plan.risk_level === "HIGH" ? "critical" : plan.risk_level === "MEDIUM" ? "warning" : "ok"
                }
              >
                {plan.risk_level} risk
              </Badge>
            )}
          </div>

          {isAutoGen && (
            <div className="p-2.5 rounded-[var(--radius-control)] bg-[var(--warning-surface)] border border-[var(--warning-border)] text-[var(--warning)] text-[12px] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>AutoGen run: rebuild conversation before resuming.</span>
            </div>
          )}

          {planLoading ? (
            <Skeleton className="h-20 w-full" />
          ) : (
            <div className="space-y-2.5 text-[12px]">
              <div className="flex items-center justify-between p-2.5 rounded-[var(--radius-control)] bg-[var(--surface-2)] border border-[var(--border)]">
                <span className="font-mono font-bold text-[var(--text)]">
                  {plan?.proposed_actions?.[0]?.action_type || "RESUME"}
                </span>
                <span className="font-mono text-[11px] text-[var(--muted)]">{trustSummary}</span>
              </div>
              <p className="text-[var(--muted)] leading-snug">
                {plan?.proposed_actions?.[0]?.reason || plan?.diagnosis || incident.description}
              </p>
            </div>
          )}
        </section>

        <section className="p-4 rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--surface-1)] space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[12px] font-mono font-semibold uppercase tracking-wider text-[var(--muted)]">
              Audit Log
            </h2>
            <Link to={`/runs/${incident.run_id}`} className="text-[11px] font-mono text-[var(--info)] hover:underline">
              Full run →
            </Link>
          </div>

          {auditEntries.length === 0 ? (
            <div className="py-5 text-center text-[12px] font-mono text-[var(--muted)]">No audit actions yet</div>
          ) : (
            <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[var(--radius-control)] bg-[var(--surface-2)] max-h-40 overflow-y-auto">
              {auditEntries.map((audit, idx) => (
                <div key={idx} className="px-3 py-2 flex items-center justify-between gap-2 text-[12px]">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono font-medium text-[var(--text)] truncate">{audit.action}</span>
                    <Badge
                      variant={
                        audit.result === "SUCCESS" ? "ok" : audit.result === "FAILURE" ? "critical" : "neutral"
                      }
                    >
                      {audit.result}
                    </Badge>
                  </div>
                  <span className="font-mono text-[11px] text-[var(--muted)] shrink-0">
                    {relativeTime(audit.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Confirm Approve */}
      <Dialog open={isApproveOpen} onOpenChange={setIsApproveOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Approve & Resume</DialogTitle>
            <DialogDescription>
              Run <span className="font-mono text-[var(--text)]">{incident.run_id.slice(0, 14)}</span> will resume via{" "}
              <span className="font-mono text-[var(--text)]">{plan?.proposed_actions?.[0]?.action_type || "RESUME"}</span>.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setIsApproveOpen(false)} disabled={approveMutation.isPending}>
              Cancel
            </Button>
            <Button variant="primary" loading={approveMutation.isPending} onClick={() => approveMutation.mutate()}>
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Reject */}
      <Dialog open={isRejectOpen} onOpenChange={setIsRejectOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Reject Plan</DialogTitle>
            <DialogDescription>
              Run <span className="font-mono text-[var(--text)]">{incident.run_id.slice(0, 14)}</span> will stay paused.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setIsRejectOpen(false)} disabled={rejectMutation.isPending}>
              Cancel
            </Button>
            <Button variant="danger" loading={rejectMutation.isPending} onClick={() => rejectMutation.mutate()}>
              Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

import { useState, useMemo } from "react";
import { ArrowRight, Play, RotateCw, ShieldAlert, Wrench, CheckCircle2, XCircle, Cpu } from "lucide-react";
import type { TimelineEntry } from "../types";
import { cn, relativeTime } from "../utils";
import { Badge } from "./ui";

interface FlowNode {
  id: string;
  kind: "start" | "tool" | "event" | "incident" | "audit";
  label: string;
  sublabel?: string;
  count: number;
  seqRange: string;
  timestamp: string;
  status: "ok" | "warning" | "critical" | "info" | "neutral";
  cost: number;
  tokens: number;
  latencyMs?: number;
  argsHash?: string;
  respHash?: string;
  failureType?: string;
  actorId?: string;
}

interface AgentFlowMapProps {
  timeline: TimelineEntry[];
  compact?: boolean;
  highlightTool?: string;
}

export function AgentFlowMap({ timeline, compact = false, highlightTool }: AgentFlowMapProps) {
  const [mode, setMode] = useState<"grouped" | "expanded">("grouped");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const nodes = useMemo(() => {
    const raw: FlowNode[] = timeline.map((entry, idx) => {
      const d = (entry.data || {}) as Record<string, any>;
      if (entry.type === "incident") {
        return {
          id: `inc_${idx}`,
          kind: "incident",
          label: String(d.failure_type || "INCIDENT"),
          sublabel: d.observed_value != null && d.threshold != null ? `${d.observed_value}/${d.threshold}` : undefined,
          count: 1,
          seqRange: "BREAKER",
          timestamp: entry.timestamp,
          status: "critical",
          cost: 0,
          tokens: 0,
          failureType: String(d.failure_type || ""),
        };
      }

      if (entry.type === "audit") {
        const action = String(d.action || "AUDIT");
        const isRes = action.includes("APPROV") || action.includes("RESUM");
        const isFail = d.result === "FAILURE" || action.includes("REJECT") || action.includes("TRIP");
        return {
          id: `aud_${idx}`,
          kind: "audit",
          label: action,
          sublabel: d.actor_id ? String(d.actor_id) : String(d.actor_type || "SYSTEM"),
          count: 1,
          seqRange: "GATE",
          timestamp: entry.timestamp,
          status: isRes ? "ok" : isFail ? "warning" : "neutral",
          cost: 0,
          tokens: 0,
          actorId: d.actor_id ? String(d.actor_id) : undefined,
        };
      }

      const evType = String(d.event_type || "EVENT");
      const tool = d.tool ? String(d.tool) : "";
      const isStart = evType === "RUN_STARTED";
      const tokens = Number(d.tokens?.total ?? 0);
      const cost = Number(d.cost ?? 0);
      const latencyMs = typeof d.latency_ms === "number" ? d.latency_ms : undefined;
      const seq = d.sequence_number != null ? `#${d.sequence_number}` : `#${idx}`;

      return {
        id: `ev_${idx}`,
        kind: isStart ? "start" : tool ? "tool" : "event",
        label: tool || evType,
        sublabel: tool ? evType : undefined,
        count: 1,
        seqRange: seq,
        timestamp: entry.timestamp,
        status: isStart ? "ok" : highlightTool && tool === highlightTool ? "warning" : "info",
        cost,
        tokens,
        latencyMs,
        argsHash: d.arguments_hash ? String(d.arguments_hash) : undefined,
        respHash: d.response_hash ? String(d.response_hash) : undefined,
      };
    });

    if (mode === "expanded") return raw;

    // Aggregated mode: collapse consecutive identical tool + argsHash calls
    const grouped: FlowNode[] = [];
    for (const node of raw) {
      const prev = grouped[grouped.length - 1];
      const sameToolLoop =
        prev &&
        prev.kind === "tool" &&
        node.kind === "tool" &&
        prev.label === node.label &&
        (prev.argsHash || "") === (node.argsHash || "");

      if (sameToolLoop) {
        prev.count += 1;
        prev.cost += node.cost;
        prev.tokens += node.tokens;
        prev.timestamp = node.timestamp;
        if (node.latencyMs != null) prev.latencyMs = node.latencyMs;
        const firstSeq = prev.seqRange.split("–")[0];
        prev.seqRange = `${firstSeq}–${node.seqRange}`;
        if (prev.count >= 3) prev.status = "warning";
        if (prev.count >= 4 || (highlightTool && prev.label === highlightTool)) prev.status = "critical";
      } else {
        grouped.push({ ...node });
      }
    }
    return grouped;
  }, [timeline, mode, highlightTool]);

  const activeNode = useMemo(
    () => nodes.find((n) => n.id === selectedId) || nodes[nodes.length - 1] || null,
    [nodes, selectedId]
  );

  if (timeline.length === 0) {
    return (
      <div className="p-5 rounded-[var(--radius-control)] bg-[var(--surface-2)] border border-[var(--border)] text-center text-[12px] font-mono text-[var(--muted)]">
        No execution steps recorded yet
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Map Controls */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--muted)]">
          <span className="uppercase tracking-wider font-semibold">Execution Map</span>
          <span className="text-[var(--faint)]">·</span>
          <span className="tabular-nums">{nodes.length} nodes</span>
        </div>

        <div className="flex items-center p-0.5 bg-[var(--surface-2)] border border-[var(--border)] rounded-[var(--radius-control)] font-mono text-[11px]">
          <button
            type="button"
            onClick={() => setMode("grouped")}
            className={cn(
              "px-2 py-0.5 rounded-[var(--radius-sm)] transition-colors cursor-pointer",
              mode === "grouped" ? "bg-[var(--surface-3)] text-[var(--text)] font-semibold" : "text-[var(--muted)] hover:text-[var(--text)]"
            )}
          >
            Grouped
          </button>
          <button
            type="button"
            onClick={() => setMode("expanded")}
            className={cn(
              "px-2 py-0.5 rounded-[var(--radius-sm)] transition-colors cursor-pointer",
              mode === "expanded" ? "bg-[var(--surface-3)] text-[var(--text)] font-semibold" : "text-[var(--muted)] hover:text-[var(--text)]"
            )}
          >
            Expanded
          </button>
        </div>
      </div>

      {/* Node Canvas */}
      <div
        className={cn(
          "bg-dot-grid rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--bg)] overflow-x-auto",
          compact ? "p-3" : "p-4"
        )}
      >
        <div className="flex items-center gap-2 min-w-max">
          {nodes.map((node, idx) => {
            const isSelected = activeNode?.id === node.id;
            const borderColor =
              node.status === "critical"
                ? "border-[var(--critical-border)] bg-[var(--critical-surface)]"
                : node.status === "warning"
                ? "border-[var(--warning-border)] bg-[var(--warning-surface)]"
                : node.status === "ok"
                ? "border-[var(--ok-border)] bg-[var(--ok-surface)]"
                : "border-[var(--border)] bg-[var(--surface-1)]";

            const Icon =
              node.kind === "start"
                ? Play
                : node.kind === "incident"
                ? ShieldAlert
                : node.kind === "audit"
                ? node.status === "ok"
                  ? CheckCircle2
                  : XCircle
                : node.count > 1
                ? RotateCw
                : node.kind === "tool"
                ? Wrench
                : Cpu;

            return (
              <div key={node.id} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedId(node.id)}
                  className={cn(
                    "text-left rounded-[var(--radius-panel)] border px-3 py-2 font-mono transition-all cursor-pointer min-w-[138px] max-w-[190px]",
                    borderColor,
                    isSelected && "ring-1 ring-[var(--brand)] border-[var(--brand)]"
                  )}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 uppercase font-semibold",
                        node.status === "critical"
                          ? "text-[var(--critical)]"
                          : node.status === "warning"
                          ? "text-[var(--warning)]"
                          : node.status === "ok"
                          ? "text-[var(--ok)]"
                          : "text-[var(--info)]"
                      )}
                    >
                      <Icon className="w-3 h-3 shrink-0" />
                      {node.seqRange}
                    </span>

                    {node.count > 1 && (
                      <span
                        className={cn(
                          "px-1.5 py-0.2 rounded text-[10px] font-bold tabular-nums",
                          node.status === "critical"
                            ? "bg-[var(--critical)] text-white"
                            : "bg-[var(--warning)] text-black"
                        )}
                      >
                        ×{node.count}
                      </span>
                    )}
                  </div>

                  <div className="text-[12px] font-semibold text-[var(--text)] truncate mt-1" title={node.label}>
                    {node.label}
                  </div>

                  <div className="text-[10px] text-[var(--muted)] flex items-center justify-between gap-2 mt-0.5 tabular-nums">
                    <span className="truncate">{node.sublabel || (node.latencyMs != null ? `${node.latencyMs}ms` : "—")}</span>
                    {node.cost > 0 && <span>${node.cost.toFixed(3)}</span>}
                  </div>
                </button>

                {idx < nodes.length - 1 && (
                  <ArrowRight
                    className={cn(
                      "w-3.5 h-3.5 shrink-0",
                      node.status === "critical" ? "text-[var(--critical)]" : "text-[var(--faint)]"
                    )}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Inline Selected Node Inspector */}
      {activeNode && (
        <div className="px-3 py-2 rounded-[var(--radius-control)] bg-[var(--surface-2)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <Badge
              variant={
                activeNode.status === "critical"
                  ? "critical"
                  : activeNode.status === "warning"
                  ? "warning"
                  : activeNode.status === "ok"
                  ? "ok"
                  : "info"
              }
            >
              {activeNode.kind.toUpperCase()}
            </Badge>
            <span className="font-semibold text-[var(--text)]">{activeNode.label}</span>
            {activeNode.count > 1 && (
              <span className="text-[var(--warning)]">{activeNode.count} repeated calls</span>
            )}
            {activeNode.argsHash && (
              <span className="text-[var(--muted)]">args:{activeNode.argsHash.slice(0, 10)}</span>
            )}
            {activeNode.respHash && (
              <span className="text-[var(--muted)]">resp:{activeNode.respHash.slice(0, 10)}</span>
            )}
          </div>

          <div className="flex items-center gap-3 text-[var(--muted)] tabular-nums shrink-0">
            {activeNode.tokens > 0 && <span>{activeNode.tokens.toLocaleString()} tok</span>}
            {activeNode.cost > 0 && <span>${activeNode.cost.toFixed(4)}</span>}
            {activeNode.latencyMs != null && <span>{activeNode.latencyMs}ms</span>}
            <span>{relativeTime(activeNode.timestamp)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

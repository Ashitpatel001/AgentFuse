import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api";
import { useRole } from "../hooks/useRole";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Badge,
  Button,
  Input,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  EmptyState,
  LoadingState,
  ErrorState,
} from "../components/ui";
import { Key, Users, Bell, Download, Plus, Trash2, Copy, Check, CheckCircle2 } from "lucide-react";
import { relativeTime } from "../utils";

export function SettingsView() {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get("tab") || "keys";
  const { isAdmin } = useRole();

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-5 animate-fade-in">
      <div>
        <h1 className="text-[18px] font-bold text-[var(--text)] tracking-tight">Admin</h1>
        <p className="text-[12px] font-mono text-[var(--muted)]">Keys, team access, webhooks, and exports</p>
      </div>

      <Tabs value={currentTab} onValueChange={(v) => setSearchParams({ tab: v }, { replace: true })} className="space-y-4">
        <TabsList className="bg-[var(--surface-1)] p-1 border border-[var(--border)]">
          <TabsTrigger value="keys" className="flex items-center gap-1.5">
            <Key className="w-3.5 h-3.5" />
            <span>API Keys</span>
          </TabsTrigger>
          <TabsTrigger value="team" className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" />
            <span>Team</span>
          </TabsTrigger>
          <TabsTrigger value="webhooks" className="flex items-center gap-1.5">
            <Bell className="w-3.5 h-3.5" />
            <span>Webhooks</span>
          </TabsTrigger>
          <TabsTrigger value="export" className="flex items-center gap-1.5">
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="keys">
          <ApiKeysTab isAdmin={isAdmin} />
        </TabsContent>
        <TabsContent value="team">
          <TeamTab isAdmin={isAdmin} />
        </TabsContent>
        <TabsContent value="webhooks">
          <WebhooksTab isAdmin={isAdmin} />
        </TabsContent>
        <TabsContent value="export">
          <AuditExportTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ApiKeysTab({ isAdmin }: { isAdmin: boolean }) {
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [keyName, setKeyName] = useState("");
  const [keyRole, setKeyRole] = useState("OPERATOR");
  const [createdRawKey, setCreatedRawKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);

  const { data: keys = [], isLoading, error } = useQuery({
    queryKey: ["apiKeys"],
    queryFn: () => api.getKeys(),
    enabled: isAdmin,
  });

  const createMutation = useMutation({
    mutationFn: () => api.createKey(keyName.trim(), keyRole),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["apiKeys"] });
      setCreatedRawKey(data.raw_key);
      setShowCreate(false);
      setKeyName("");
    },
  });

  const revokeMutation = useMutation({
    mutationFn: (id: string) => api.revokeKey(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["apiKeys"] });
      setConfirmRevokeId(null);
    },
  });

  if (!isAdmin) {
    return <EmptyState title="Admin required" description="Only ADMIN accounts can manage API keys." icon={Key} />;
  }
  if (isLoading) return <LoadingState message="Loading keys..." />;
  if (error) return <ErrorState title="Failed to load keys" error={error} />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-mono text-[var(--muted)]">{keys.length} active keys</span>
        <Button variant="primary" size="sm" onClick={() => setShowCreate(true)}>
          <Plus className="w-3.5 h-3.5" />
          New Key
        </Button>
      </div>

      {createdRawKey && (
        <div className="p-3.5 rounded-[var(--radius-panel)] border border-[var(--ok-border)] bg-[var(--ok-surface)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--ok)]">
              <CheckCircle2 className="w-4 h-4" />
              Copy key now — shown once
            </span>
            <Button variant="ghost" size="sm" onClick={() => setCreatedRawKey(null)}>
              Dismiss
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <code className="flex-1 p-2 rounded bg-[var(--surface-1)] border border-[var(--border)] font-mono text-[12px] text-[var(--text)] break-all">
              {createdRawKey}
            </code>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                navigator.clipboard.writeText(createdRawKey);
                setCopiedKey(true);
                setTimeout(() => setCopiedKey(false), 1500);
              }}
            >
              {copiedKey ? <Check className="w-3.5 h-3.5 text-[var(--ok)]" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey ? "Copied" : "Copy"}
            </Button>
          </div>
        </div>
      )}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Prefix</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Created</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {keys.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="text-center py-6 text-[12px] text-[var(--muted)] font-mono">
                No API keys
              </TableCell>
            </TableRow>
          ) : (
            keys.map((k) => (
              <TableRow key={k.key_id}>
                <TableCell className="font-medium text-[var(--text)]">{k.name || "Key"}</TableCell>
                <TableCell className="font-mono text-[12px] text-[var(--muted)]">{k.key_prefix}...</TableCell>
                <TableCell>
                  <Badge variant={k.role === "ADMIN" ? "critical" : k.role === "OPERATOR" ? "warning" : "neutral"}>
                    {k.role}
                  </Badge>
                </TableCell>
                <TableCell className="font-mono text-[12px] text-[var(--muted)]">
                  {relativeTime(k.created_at)}
                </TableCell>
                <TableCell className="text-right">
                  {confirmRevokeId === k.key_id ? (
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        variant="danger"
                        size="sm"
                        loading={revokeMutation.isPending}
                        onClick={() => revokeMutation.mutate(k.key_id)}
                      >
                        Confirm
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setConfirmRevokeId(null)}>
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmRevokeId(k.key_id)}
                      className="text-[var(--critical)] hover:bg-[var(--critical-surface)]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Revoke
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Create API Key</DialogTitle>
            <DialogDescription>Generate an organization key for SDKs or gateway calls.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <div>
              <label className="text-[11px] font-mono text-[var(--muted)] block mb-1">Name</label>
              <Input placeholder="prod-worker" value={keyName} onChange={(e) => setKeyName(e.target.value)} />
            </div>
            <div>
              <label className="text-[11px] font-mono text-[var(--muted)] block mb-1">Role</label>
              <select
                value={keyRole}
                onChange={(e) => setKeyRole(e.target.value)}
                className="w-full bg-[var(--surface-2)] border border-[var(--border)] rounded-[var(--radius-control)] px-3 py-1.5 text-[13px] text-[var(--text)]"
              >
                <option value="VIEWER">VIEWER</option>
                <option value="OPERATOR">OPERATOR</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
            {createMutation.isError && (
              <p className="text-[12px] font-mono text-[var(--critical)]">
                {(createMutation.error as Error).message}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={!keyName.trim() || createMutation.isPending}
              loading={createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              Generate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function TeamTab({ isAdmin }: { isAdmin: boolean }) {
  const queryClient = useQueryClient();
  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("OPERATOR");
  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const { data: users = [], isLoading, error } = useQuery({
    queryKey: ["users"],
    queryFn: () => api.getUsers(),
    enabled: isAdmin,
  });

  const inviteMutation = useMutation({
    mutationFn: () => api.invite(inviteEmail.trim(), inviteRole),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      setInviteToken(data.invite_token);
      setShowInvite(false);
      setInviteEmail("");
    },
  });

  if (!isAdmin) {
    return <EmptyState title="Admin required" description="Only ADMIN accounts can manage team members." icon={Users} />;
  }
  if (isLoading) return <LoadingState message="Loading team..." />;
  if (error) return <ErrorState title="Failed to load team" error={error} />;

  const inviteUrl = inviteToken ? `${window.location.origin}/accept-invite?token=${inviteToken}` : "";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-mono text-[var(--muted)]">{users.length} members</span>
        <Button variant="primary" size="sm" onClick={() => setShowInvite(true)}>
          <Plus className="w-3.5 h-3.5" />
          Invite
        </Button>
      </div>

      {inviteToken && (
        <div className="p-3.5 rounded-[var(--radius-panel)] border border-[var(--ok-border)] bg-[var(--ok-surface)] space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--ok)]">
              <CheckCircle2 className="w-4 h-4" />
              Single-use invite link (72h)
            </span>
            <Button variant="ghost" size="sm" onClick={() => setInviteToken(null)}>
              Dismiss
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <code className="flex-1 p-2 rounded bg-[var(--surface-1)] border border-[var(--border)] font-mono text-[12px] text-[var(--text)] break-all">
              {inviteUrl}
            </code>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                navigator.clipboard.writeText(inviteUrl);
                setCopiedLink(true);
                setTimeout(() => setCopiedLink(false), 1500);
              }}
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-[var(--ok)]" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedLink ? "Copied" : "Copy"}
            </Button>
          </div>
        </div>
      )}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Email</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Joined</TableHead>
            <TableHead className="text-right">Last Login</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((u) => (
            <TableRow key={u.user_id}>
              <TableCell className="font-medium text-[var(--text)]">{u.email}</TableCell>
              <TableCell>
                <Badge variant={u.role === "ADMIN" ? "critical" : u.role === "OPERATOR" ? "warning" : "neutral"}>
                  {u.role}
                </Badge>
              </TableCell>
              <TableCell>
                <Badge variant={u.status === "ACTIVE" ? "ok" : "neutral"} dot>
                  {u.status}
                </Badge>
              </TableCell>
              <TableCell className="font-mono text-[12px] text-[var(--muted)]">{relativeTime(u.created_at)}</TableCell>
              <TableCell className="text-right font-mono text-[12px] text-[var(--muted)]">
                {u.last_login_at ? relativeTime(u.last_login_at) : "Never"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={showInvite} onOpenChange={setShowInvite}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Invite Member</DialogTitle>
            <DialogDescription>Create a single-use invitation link.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <div>
              <label className="text-[11px] font-mono text-[var(--muted)] block mb-1">Email</label>
              <Input
                type="email"
                placeholder="operator@company.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="text-[11px] font-mono text-[var(--muted)] block mb-1">Role</label>
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value)}
                className="w-full bg-[var(--surface-2)] border border-[var(--border)] rounded-[var(--radius-control)] px-3 py-1.5 text-[13px] text-[var(--text)]"
              >
                <option value="VIEWER">VIEWER</option>
                <option value="OPERATOR">OPERATOR</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
            {inviteMutation.isError && (
              <p className="text-[12px] font-mono text-[var(--critical)]">
                {(inviteMutation.error as Error).message}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setShowInvite(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={!inviteEmail.trim() || inviteMutation.isPending}
              loading={inviteMutation.isPending}
              onClick={() => inviteMutation.mutate()}
            >
              Send Invite
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function WebhooksTab({ isAdmin }: { isAdmin: boolean }) {
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [targetType, setTargetType] = useState("slack");
  const [url, setUrl] = useState("");
  const [minSeverity, setMinSeverity] = useState("HIGH");

  const { data: webhooks = [], isLoading, error } = useQuery({
    queryKey: ["webhooks"],
    queryFn: () => api.getWebhooks(),
    enabled: isAdmin,
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api.getNotifications(20),
    enabled: isAdmin,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      api.createWebhook({
        target_type: targetType,
        url: url.trim(),
        min_severity: minSeverity,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["webhooks"] });
      setShowCreate(false);
      setUrl("");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteWebhook(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["webhooks"] }),
  });

  if (!isAdmin) {
    return <EmptyState title="Admin required" description="Only ADMIN accounts can manage webhooks." icon={Bell} />;
  }
  if (isLoading) return <LoadingState message="Loading webhooks..." />;
  if (error) return <ErrorState title="Failed to load webhooks" error={error} />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-mono text-[var(--muted)]">{webhooks.length} endpoints</span>
        <Button variant="primary" size="sm" onClick={() => setShowCreate(true)}>
          <Plus className="w-3.5 h-3.5" />
          Add Webhook
        </Button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Type</TableHead>
            <TableHead>URL</TableHead>
            <TableHead>Severity</TableHead>
            <TableHead>Created</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {webhooks.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5} className="text-center py-6 text-[12px] text-[var(--muted)] font-mono">
                No webhooks
              </TableCell>
            </TableRow>
          ) : (
            webhooks.map((w) => (
              <TableRow key={w.webhook_id}>
                <TableCell className="font-mono uppercase text-[12px] font-semibold">{w.target_type}</TableCell>
                <TableCell className="font-mono text-[12px] text-[var(--muted)] truncate max-w-xs">{w.url}</TableCell>
                <TableCell>
                  <Badge variant={w.min_severity === "CRITICAL" ? "critical" : "warning"}>{w.min_severity}</Badge>
                </TableCell>
                <TableCell className="font-mono text-[12px] text-[var(--muted)]">{relativeTime(w.created_at)}</TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteMutation.mutate(w.webhook_id)}
                    className="text-[var(--critical)] hover:bg-[var(--critical-surface)]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <div className="space-y-2.5">
        <h3 className="text-[12px] font-mono font-semibold uppercase tracking-wider text-[var(--muted)]">
          Recent Dispatches
        </h3>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Status</TableHead>
              <TableHead>Incident</TableHead>
              <TableHead>Target</TableHead>
              <TableHead className="text-right">Sent</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {notifications.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-5 text-[12px] text-[var(--muted)] font-mono">
                  No dispatches recorded
                </TableCell>
              </TableRow>
            ) : (
              notifications.map((n) => (
                <TableRow key={n.notification_id}>
                  <TableCell>
                    <Badge variant={n.status === "SUCCESS" || n.status === "DELIVERED" ? "ok" : "critical"}>
                      {n.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-[12px]">{n.incident_id?.slice(0, 8) || "—"}</TableCell>
                  <TableCell className="font-mono text-[12px] text-[var(--muted)] truncate max-w-xs">
                    {n.target_url || n.target_type || "—"}
                  </TableCell>
                  <TableCell className="text-right font-mono text-[12px] text-[var(--muted)]">
                    {relativeTime(n.sent_at || n.created_at)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Add Webhook</DialogTitle>
            <DialogDescription>Alert endpoint for circuit-breaker trips.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <div>
              <label className="text-[11px] font-mono text-[var(--muted)] block mb-1">Platform</label>
              <select
                value={targetType}
                onChange={(e) => setTargetType(e.target.value)}
                className="w-full bg-[var(--surface-2)] border border-[var(--border)] rounded-[var(--radius-control)] px-3 py-1.5 text-[13px] text-[var(--text)]"
              >
                <option value="slack">Slack</option>
                <option value="pagerduty">PagerDuty</option>
                <option value="opsgenie">Opsgenie</option>
                <option value="generic">Generic JSON</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-mono text-[var(--muted)] block mb-1">URL</label>
              <Input
                type="url"
                placeholder="https://hooks.slack.com/services/..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
            </div>
            <div>
              <label className="text-[11px] font-mono text-[var(--muted)] block mb-1">Min Severity</label>
              <select
                value={minSeverity}
                onChange={(e) => setMinSeverity(e.target.value)}
                className="w-full bg-[var(--surface-2)] border border-[var(--border)] rounded-[var(--radius-control)] px-3 py-1.5 text-[13px] text-[var(--text)]"
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
            </div>
            {createMutation.isError && (
              <p className="text-[12px] font-mono text-[var(--critical)]">
                {(createMutation.error as Error).message}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={!url.trim() || createMutation.isPending}
              loading={createMutation.isPending}
              onClick={() => createMutation.mutate()}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AuditExportTab() {
  const [format, setFormat] = useState<"csv" | "json">("csv");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [agentId, setAgentId] = useState("");
  const [failureType, setFailureType] = useState("");
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  const handleExport = async () => {
    setIsExporting(true);
    setExportError("");
    try {
      await api.downloadAuditExport({
        format,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        agentId: agentId.trim() || undefined,
        failureType: failureType || undefined,
      });
    } catch (err: any) {
      setExportError(err.message || "Export failed");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="max-w-lg p-4 border border-[var(--border)] rounded-[var(--radius-panel)] bg-[var(--surface-1)] space-y-3.5">
      {exportError && (
        <div className="p-2.5 rounded-[var(--radius-control)] bg-[var(--critical-surface)] border border-[var(--critical-border)] text-[var(--critical)] text-[12px] font-mono">
          {exportError}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        {(["csv", "json"] as const).map((fmt) => (
          <button
            key={fmt}
            type="button"
            onClick={() => setFormat(fmt)}
            className={`h-9 rounded-[var(--radius-control)] border text-[12px] font-mono font-semibold uppercase cursor-pointer ${
              format === fmt
                ? "bg-[var(--surface-3)] border-[var(--brand)] text-[var(--text)]"
                : "bg-[var(--surface-2)] border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]"
            }`}
          >
            {fmt}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-[11px] font-mono text-[var(--muted)] block mb-1">From</label>
          <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
        </div>
        <div>
          <label className="text-[11px] font-mono text-[var(--muted)] block mb-1">To</label>
          <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-[11px] font-mono text-[var(--muted)] block mb-1">Agent</label>
          <Input placeholder="Optional" value={agentId} onChange={(e) => setAgentId(e.target.value)} />
        </div>
        <div>
          <label className="text-[11px] font-mono text-[var(--muted)] block mb-1">Type</label>
          <select
            value={failureType}
            onChange={(e) => setFailureType(e.target.value)}
            className="w-full bg-[var(--surface-2)] border border-[var(--border)] rounded-[var(--radius-control)] px-3 py-1.5 text-[13px] text-[var(--text)]"
          >
            <option value="">All</option>
            <option value="STUCK_LOOP">STUCK_LOOP</option>
            <option value="BUDGET_EXCEEDED">BUDGET_EXCEEDED</option>
          </select>
        </div>
      </div>

      <Button variant="primary" loading={isExporting} onClick={handleExport} className="w-full">
        <Download className="w-4 h-4" />
        Download Archive
      </Button>
    </div>
  );
}

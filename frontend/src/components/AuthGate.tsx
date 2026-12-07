import { useState, useEffect } from "react";
import type { ReactNode, FormEvent } from "react";
import { api, setApiKey, clearApiKey, type AuthUser } from "../api";
import { AuthContext } from "../context/AuthContext";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Zap, KeyRound, Mail } from "lucide-react";

export function AuthGate({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [mode, setMode] = useState<"password" | "apikey">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const u = await api.me();
        setUser(u);
        sessionStorage.setItem("agentfuse_role", u.role);
      } catch {
        setUser(null);
      } finally {
        setChecking(false);
      }
    })();
  }, []);

  async function finishLogin(u: AuthUser) {
    setUser(u);
    sessionStorage.setItem("agentfuse_role", u.role);
  }

  async function handlePasswordLogin(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    try {
      const u = await api.login(email.trim(), password);
      clearApiKey();
      await finishLogin(u);
    } catch (err: unknown) {
      const msg = err instanceof Error && err.message ? err.message : "Invalid email or password";
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  }

  async function handleApiKeyLogin(token: string) {
    if (!token) return;
    setLoading(true);
    setErrorMsg("");
    setApiKey(token);
    try {
      await finishLogin(await api.me());
    } catch {
      clearApiKey();
      setErrorMsg("Invalid API key");
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    try {
      await api.logout();
    } catch {
      /* best-effort */
    }
    clearApiKey();
    sessionStorage.removeItem("agentfuse_role");
    setUser(null);
    queryClient.clear();
  }

  if (checking) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-[var(--muted)] animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center p-4">
        <div className="w-full max-w-[380px] bg-[var(--surface-1)] border border-[var(--border-strong)] rounded-[var(--radius-panel)] p-6 shadow-[var(--shadow-dialog)] space-y-5 animate-fade-in">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-[var(--brand)] rounded-[var(--radius-control)] flex items-center justify-center text-white">
              <Zap className="w-4 h-4 fill-current" />
            </div>
            <div>
              <div className="text-[16px] font-bold text-[var(--text)] tracking-tight leading-tight">
                AgentFuse
              </div>
              <div className="text-[11px] font-mono text-[var(--muted)]">Admin Console</div>
            </div>
          </div>

          <div className="grid grid-cols-2 p-0.5 bg-[var(--surface-2)] border border-[var(--border)] rounded-[var(--radius-control)] text-[12px]">
            <button
              type="button"
              onClick={() => {
                setMode("password");
                setErrorMsg("");
              }}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-[var(--radius-sm)] font-medium transition-colors cursor-pointer ${
                mode === "password"
                  ? "bg-[var(--surface-3)] text-[var(--text)]"
                  : "text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              Email
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("apikey");
                setErrorMsg("");
              }}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-[var(--radius-sm)] font-medium transition-colors cursor-pointer ${
                mode === "apikey"
                  ? "bg-[var(--surface-3)] text-[var(--text)]"
                  : "text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              API Key
            </button>
          </div>

          {errorMsg && (
            <div className="px-3 py-2 rounded-[var(--radius-control)] bg-[var(--critical-surface)] border border-[var(--critical-border)] text-[var(--critical)] text-[12px] font-mono">
              {errorMsg}
            </div>
          )}

          {mode === "password" ? (
            <form onSubmit={handlePasswordLogin} className="space-y-3.5">
              <div>
                <label htmlFor="email" className="block text-[11px] font-mono text-[var(--muted)] mb-1">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  autoFocus
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-9 bg-[var(--surface-2)] border border-[var(--border)] rounded-[var(--radius-control)] px-3 text-[13px] text-[var(--text)] placeholder:text-[var(--faint)] focus:outline-none focus:ring-1 focus:ring-[var(--brand)]"
                  placeholder="admin@company.com"
                />
              </div>
              <div>
                <label htmlFor="password" className="block text-[11px] font-mono text-[var(--muted)] mb-1">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-9 bg-[var(--surface-2)] border border-[var(--border)] rounded-[var(--radius-control)] px-3 text-[13px] text-[var(--text)] placeholder:text-[var(--faint)] focus:outline-none focus:ring-1 focus:ring-[var(--brand)]"
                  placeholder="••••••••"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full h-9 bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] hover:bg-[var(--btn-primary-hover)] font-semibold text-[13px] rounded-[var(--radius-control)] transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {loading ? "Signing in..." : "Sign in"}
              </button>
            </form>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleApiKeyLogin(apiKeyInput.trim());
              }}
              className="space-y-3.5"
            >
              <div>
                <label htmlFor="apiKey" className="block text-[11px] font-mono text-[var(--muted)] mb-1">
                  API Key
                </label>
                <input
                  id="apiKey"
                  type="password"
                  required
                  value={apiKeyInput}
                  autoFocus
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  className="w-full h-9 bg-[var(--surface-2)] border border-[var(--border)] rounded-[var(--radius-control)] px-3 text-[13px] font-mono text-[var(--text)] placeholder:text-[var(--faint)] focus:outline-none focus:ring-1 focus:ring-[var(--brand)]"
                  placeholder="af_live_..."
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full h-9 bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] hover:bg-[var(--btn-primary-hover)] font-semibold text-[13px] rounded-[var(--radius-control)] transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {loading ? "Connecting..." : "Connect"}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

<div align="center">

# AgentFuse

**The deterministic circuit breaker and live execution map for autonomous AI agents.**

Stop infinite tool loops and runaway token spend **in-flight** (`<= 24ms`, **0 LLMs** in the safety path), inspect step-by-step execution graphs, and approve safe recovery with one click.

<p>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache_2.0-111113?style=flat-square" alt="License: Apache 2.0" /></a>
  <a href="pyproject.toml"><img src="https://img.shields.io/badge/Python-3.11%2B-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python 3.11+" /></a>
  <a href="https://pypi.org/project/agentfuse/"><img src="https://img.shields.io/pypi/v/agentfuse?style=flat-square&color=FF5A1F&label=PyPI" alt="PyPI" /></a>
  <a href="tests/"><img src="https://img.shields.io/badge/Tests-170_passing-10B981?style=flat-square" alt="170 Tests Passing" /></a>
  <a href="#benchmarks"><img src="https://img.shields.io/badge/Safety_Latency-%E2%89%A424ms_%C2%B7_0_LLMs-10B981?style=flat-square" alt="Latency <=24ms" /></a>
</p>

[60s Quickstart](#60-second-quickstart) · [How It Works](#how-it-works) · [Execution Console](#execution-map--console) · [Integrations](#integrations) · [MCP](#model-context-protocol-mcp) · [Security](#security--tenant-isolation) · [API](#api-reference)

</div>

---

## Why AgentFuse

AI agents fail differently from traditional microservices: when a tool returns ambiguous output or rate limits hit, an agent can loop **50–200 times in minutes**, burning `$200+` in tokens or corrupting downstream records before a post-hoc observability tool ever sends an alert.

**Observability tells you after the money is gone. AgentFuse stops the call before it leaves.**

| Capability | Post-Run Tracers / APM | LLM-as-a-Judge Guardrails | **AgentFuse** |
| :--- | :--- | :--- | :--- |
| **When it acts** | After the run finishes | Async / 800–2,500ms per step | **Inline before upstream LLM (`<= 24ms`)** |
| **Token overhead** | Monitoring fee | Up to 2x token burn | **$0 (0 LLMs in safety path)** |
| **Reliability under stress** | Alerts only | Can hallucinate or fail with provider | **Deterministic SHA-256 + hard ceilings** |
| **State control** | None | Best-effort prompt rules | **LangGraph `interrupt()` & HTTP `429` block** |
| **Recovery** | Manual log grep | Manual restart | **Execution graph + 1-click Approve / Resume** |

---

## Execution Map & Console

AgentFuse ships with an embedded React 19 + TypeScript **Operations Console** backed by real-time Server-Sent Events (`GET /api/stream`):

- **Agent Flow Map (`Grouped` & `Expanded`):** Collapse consecutive identical tool calls into loop nodes (`x4`) with SHA-256 argument/response hashes, or unroll every step chronologically.
- **Fleet Topology:** View live agents grouped by framework (`LangGraph`, `AutoGen`, `Proxy`) alongside active gate modes (`ACTIVE` / `DEGRADED`) and run spend.
- **Action-First Incident Triage:** Inspect trip evidence, review deterministic recovery plans backed by historical pattern trust scores, and click **Approve & Resume** or **Reject** (`j` / `k` / `a` / `x` shortcuts).
- **Admin Plane:** Scoped API keys (`VIEWER`, `OPERATOR`, `ADMIN`), single-use team invitations, SSRF-hardened webhooks (Slack, PagerDuty, Opsgenie), and CSV/JSON audit export.

<p align="center">
  <img src="docs/images/image-dashboard.png" alt="AgentFuse Operations Console" width="95%" />
</p>

---

## How It Works

```mermaid
flowchart LR
    Agent["Agent / SDK\n(LangGraph · AutoGen · OpenAI)"] --> Gate["AgentFuse Gate / Proxy\n(/v1/chat/completions)"]
    Gate --> Hash["SHA-256 State Hash\n(messages + tools, 0.8ms)"]
    Hash --> Check{"Loop >= threshold\nor spend > ceiling?"}
    Check -- "Yes (<=24ms)" --> Trip["HTTP 429 / interrupt()\n$0 Upstream Burn"]
    Check -- "No" --> LLM["Upstream Provider\n(OpenAI / Anthropic BYOK)"]
    Trip --> PG[("PostgreSQL + SSE")]
    LLM --> PG
    PG --> Console["Console Map & Webhooks\n(1-Click Human Resume)"]
```

1. **Hash & Evaluate Inline:** Messages, tool names, and payloads are hashed deterministically (`SHA-256`) and checked against sliding repetition windows and hard USD run budgets.
2. **Freeze Before Waste:** If a loop (`>= 4` identical consecutive calls) or budget breach trips, AgentFuse blocks the upstream LLM request with `HTTP 429` or suspends the LangGraph checkpoint via `interrupt()`.
3. **Human-in-the-Loop Recovery:** Operators inspect the visual flow map, see why the rule tripped, and approve or reject recovery—creating an immutable audit record scoped to `org_id`.

---

## 60-Second Quickstart

### Option 1: Docker Compose (Full Stack)

Launches PostgreSQL 15 (`127.0.0.1:5434`), Redis 7 (`127.0.0.1:6380`), the FastAPI Control Plane + Proxy (`127.0.0.1:8000`), and the compiled Console UI:

```bash
git clone https://github.com/Ashitpatel001/AgentFuse.git
cd AgentFuse
docker compose up -d
```

Provision your first organization and admin user (default dev tokens are disabled in Compose):

```bash
agentfuse create-org --org-name "Acme Corp" --email "admin@acme.com"
```

Or seed realistic sample runs, incidents, and demo keys in development:

```bash
python scripts/reseed_demo_data.py --confirm-destroy
```

Open **[`http://localhost:8000`](http://localhost:8000)** (Health: [`/health`](http://localhost:8000/health) · Metrics: [`/metrics`](http://localhost:8000/metrics)).

### Option 2: Local Python + Vite Development

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .\.venv\Scripts\Activate.ps1
pip install -e ".[all,dev]"

agentfuse init
agentfuse start --port 8000
```

Run the live proxy demonstration (`examples/demo_proxy_gateway.py`) or built-in CLI simulation:

```bash
agentfuse demo
```

---

## Integrations

### 1. Zero-Code OpenAI Proxy (`/v1/chat/completions`)

Set `GATEWAY_ENABLED=true`, pass your AgentFuse tenant key in `X-API-Key` (or `X-AgentFuse-Key`), and keep your upstream provider key in `Authorization: Bearer ...` (BYOK — zero markup):

```python
from openai import OpenAI

client = OpenAI(
    base_url="http://localhost:8000/v1",
    api_key="sk-your-openai-key",
    default_headers={
        "X-API-Key": "af_live_your_tenant_key",
        "X-Agent-ID": "billing-reconciler",
        "X-Max-Budget": "2.50",
    },
)

res = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{"role": "user", "content": "Reconcile invoice #4021"}],
)
```

### 2. LangGraph In-Process Safety Gate (`interrupt()`)

Freeze graph execution cleanly at node boundaries without crashing your worker process:

```python
from agentfuse import AgentFuse
from agentfuse.adapters.langgraph import LangGraphAdapter
from langgraph.graph import StateGraph

fuse = AgentFuse(adapter=LangGraphAdapter(agent_id="support-router"))

builder = StateGraph(dict)
builder.add_node("safety_gate", fuse.safety_gate)
builder.add_node("agent_worker", worker_fn)
builder.set_entry_point("safety_gate")
builder.add_edge("safety_gate", "agent_worker")
builder.add_edge("agent_worker", "safety_gate")

graph = builder.compile()
```

### 3. AutoGen Adapter

```python
from agentfuse import AgentFuse
from agentfuse.adapters.autogen import AutoGenAdapter

fuse = AgentFuse(adapter=AutoGenAdapter(agent_id="code-review-fleet"))
safety_gate = fuse.safety_gate
telemetry = fuse.telemetry
```

### 4. Model Context Protocol (MCP)

Let **Claude Desktop**, **Cursor**, or **Windsurf** query live incidents and run execution timelines over stdio:

```json
{
  "mcpServers": {
    "agentfuse": {
      "command": "agentfuse",
      "args": ["mcp"],
      "env": {
        "DATABASE_URL": "postgresql://agentfuse:agentfusepassword@localhost:5434/agentfuse_db"
      }
    }
  }
}
```

Exposed tools: `list_open_incidents` · `get_incident_details` · `get_run_timeline`.

---

## CLI Reference

| Command | Purpose |
| :--- | :--- |
| `agentfuse init` | Verify PostgreSQL connectivity and run `yoyo` migrations |
| `agentfuse start --port 8000 --workers 4` | Launch Control Plane, Proxy Gateway, and Console UI |
| `agentfuse create-org --org-name ... --email ...` | Bootstrap an organization and Argon2id admin account |
| `agentfuse status` | Check server health, database readiness, and active runs |
| `agentfuse demo` | Trigger stuck-loop & budget-ceiling demos against local server |
| `agentfuse debug <run_id>` | Print chronological execution & audit timeline for a run |
| `agentfuse retention --days 90` | Purge raw telemetry events older than `N` days (keeps audit logs) |
| `agentfuse mcp` | Start the stdio MCP server |

---

## Security & Tenant Isolation

AgentFuse is built with defense-in-depth for multi-tenant enterprise deployments:

- **Two-Plane Authentication:** Machine plane via SHA-256 hashed API keys (`X-API-Key` / `X-AgentFuse-Key`, with immediate revocation enforcement); human plane via `Argon2id` passwords (`argon2-cffi`) and revocable `HttpOnly` `SameSite=Lax` session cookies.
- **Strict Tenant Isolation (`org_id`):** Every query, proxy call, run timeline, recovery action, and SSE event is scoped to the caller's `org_id` (`404` on cross-tenant lookups).
- **Brute-Force Lockout & CSRF:** Login locks out after 5 failures per email+IP within 15 minutes (`HTTP 429` + `Retry-After`); cookie-authenticated mutations require `X-Requested-With`.
- **SSRF-Protected Webhooks:** Outbound webhooks validate schemes (`https` only in `production`), block redirects (`5s` timeout), and reject loopback, private (`RFC 1918`), link-local, CGNAT, and cloud metadata (`169.254.169.254`) targets via DNS resolution both at registration and before dispatch.
- **Production Fail-Fast:** Startup rejects default dev tokens and default DB credentials when `ENVIRONMENT=production`.

---

## API Reference

| Method | Path | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/v1/chat/completions` | `API Key` | OpenAI-compatible proxy with loop & budget circuit breaker |
| `GET` | `/health`, `/readiness`, `/metrics` | Public | Liveness, DB readiness, and Prometheus metrics |
| `GET` | `/api/incidents` | `VIEWER` | Paginated incidents for caller's organization |
| `GET` | `/api/incidents/{id}/plan` | `VIEWER` | Deterministic recovery plan + pattern trust stats |
| `POST` | `/api/incidents/{id}/plan/approve` | `OPERATOR` | Approve recovery plan and resume run |
| `POST` | `/api/incidents/{id}/plan/reject` | `OPERATOR` | Reject recovery plan |
| `GET` | `/api/fleet` | `VIEWER` | Active/recent agents and latest run telemetry |
| `GET` | `/api/runs`, `/api/runs/{id}/timeline` | `VIEWER` | Run list and merged chronological event/incident/audit trace |
| `POST` | `/api/runs/{id}/resume` | `OPERATOR` | Resume a paused run |
| `GET` | `/api/stream` | `VIEWER` | Org-scoped real-time SSE stream (`Redis` or in-process bus) |
| `GET` | `/api/audit/export` | `OPERATOR` | Export compliance audit logs (`?format=csv` or `json`) |

Full contract: [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md) · Architecture: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)

---

## Configuration

| Variable | Default | Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | `postgresql://agentfuse:agentfusepassword@localhost:5432/agentfuse_db` | PostgreSQL connection string (Docker Compose exposes host port `5434`) |
| `REDIS_URL` | `""` | Optional Redis URI for multi-worker SSE & rate limiting (Compose host port `6380`) |
| `ENVIRONMENT` | `development` | `development` \| `testing` \| `production` |
| `GATEWAY_ENABLED` | `false` | Set `true` to enable `/v1/chat/completions` |
| `ALLOW_DEV_TOKENS` | `false` | Never enable in production; disables static dev keys when `false` |
| `DB_POOL_MIN` / `DB_POOL_SIZE` / `DB_MAX_OVERFLOW` | `2` / `10` / `20` | `psycopg2.pool.ThreadedConnectionPool` sizing |
| `API_RATE_LIMIT_PER_MIN` | `600` | Per-org API rate limit |
| `RETENTION_DAYS` | `90` | Raw event retention window |

---

## Benchmarks

Measured across **55 concurrent in-process LangGraph workers** with persistent SSE streaming:

| Metric | Result | Layer |
| :--- | :---: | :--- |
| Telemetry handover (`p50`) | **0.15 ms** | Non-blocking collector queue |
| SHA-256 state hashing (`p50`) | **0.82 ms** | Deterministic payload digest |
| Full circuit-break pipeline (`p50`) | **<= 24.0 ms** | Hash &rarr; window check &rarr; `HTTP 429` |
| Event loss under load | **0.0%** | Bounded backpressure + pool sizing |
| Upstream LLM spend after trip | **$0.00** | Aborted prior to provider call |

---

## Deployment

- **Production Docker Compose:** `docker compose -f docker-compose.prod.yml up -d` (includes Caddy reverse proxy config in [`deploy/Caddyfile`](deploy/Caddyfile) with unbuffered SSE `flush_interval -1`).
- **GCP Cloud Run + Serverless Postgres:** Multi-stage [`Dockerfile`](Dockerfile) builds the frontend SPA into `agentfuse/server/static/` and honors dynamic `$PORT`.

---

## Roadmap

- **v0.1.0 (Current):** OpenAI proxy gateway, LangGraph & AutoGen adapters, deterministic loop/budget breakers, grouped/expanded agent flow map, fleet topology, MCP server, multi-tenant auth, SSRF/CSRF hardening, CSV/JSON audit export.
- **v0.2.0:** Time-partitioned PostgreSQL event retention, native CrewAI callback handler, OpenTelemetry span exporter, semantic loop clustering.
- **v0.3.0:** SAML 2.0 / OIDC SSO and multi-approver compliance sign-off.

---

## Contributing & License

Licensed under the **[Apache License, Version 2.0](LICENSE)**. Contributions welcome — see [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

```bash
pytest tests/ -q
```

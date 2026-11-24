import uuid
from datetime import datetime, timezone
import pytest
from fastapi.testclient import TestClient
from agentfuse.config import settings
from agentfuse.server.api import app
from agentfuse.models.auth import hash_key
from agentfuse.storage.postgres import get_connection

client = TestClient(app)


@pytest.fixture
def enable_gateway(monkeypatch):
    monkeypatch.setattr(settings, "GATEWAY_ENABLED", True)


@pytest.fixture
def db_keys():
    """Isolated test database fixture providing dynamically generated valid and revoked API keys."""
    org_id = f"org_gw_{uuid.uuid4().hex[:8]}"
    raw_valid_key = f"af_live_operator_{org_id}_{uuid.uuid4().hex[:6]}"
    raw_revoked_key = f"af_live_revoked_{org_id}_{uuid.uuid4().hex[:6]}"

    valid_key_id = str(uuid.uuid4())
    revoked_key_id = str(uuid.uuid4())

    with get_connection() as conn:
        with conn.cursor() as cur:
            # Seed organization
            cur.execute(
                """INSERT INTO organizations (org_id, name, created_at)
                   VALUES (%s, %s, %s) ON CONFLICT (org_id) DO NOTHING;""",
                (org_id, f"Gateway Test Org {org_id}", datetime.now(timezone.utc)),
            )
            # Seed valid API key
            cur.execute(
                """INSERT INTO api_keys (key_id, key_hash, key_prefix, name, org_id, role, created_at)
                   VALUES (%s, %s, %s, %s, %s, %s, %s)""",
                (
                    valid_key_id,
                    hash_key(raw_valid_key),
                    raw_valid_key[:16] + "...",
                    f"{org_id} Valid Key",
                    org_id,
                    "OPERATOR",
                    datetime.now(timezone.utc),
                ),
            )
            # Seed revoked API key
            cur.execute(
                """INSERT INTO api_keys (key_id, key_hash, key_prefix, name, org_id, role, created_at, revoked_at)
                   VALUES (%s, %s, %s, %s, %s, %s, %s, %s)""",
                (
                    revoked_key_id,
                    hash_key(raw_revoked_key),
                    raw_revoked_key[:16] + "...",
                    f"{org_id} Revoked Key",
                    org_id,
                    "OPERATOR",
                    datetime.now(timezone.utc),
                    datetime.now(timezone.utc),
                ),
            )
        conn.commit()

    yield {
        "valid": raw_valid_key,
        "revoked": raw_revoked_key,
        "org_id": org_id,
        "valid_key_id": valid_key_id,
        "revoked_key_id": revoked_key_id,
    }

    # Teardown: delete test keys and org
    with get_connection() as conn:
        with conn.cursor() as cur:
            cur.execute("DELETE FROM api_keys WHERE org_id = %s", (org_id,))
            cur.execute("DELETE FROM organizations WHERE org_id = %s", (org_id,))
        conn.commit()


def test_gateway_disabled_by_default(db_keys):
    """Verify that when GATEWAY_ENABLED is False (default):
    - Unauthenticated requests are rejected with 401 Not authenticated.
    - Authenticated requests with valid key return 404 Gateway disabled.
    """
    assert settings.GATEWAY_ENABLED is False
    payload = {
        "model": "gpt-4o-mini",
        "messages": [{"role": "user", "content": "Hello"}]
    }

    # 1. Unauthenticated request rejected before gateway logic
    resp_unauth = client.post("/v1/chat/completions", json=payload)
    assert resp_unauth.status_code == 401
    assert "Not authenticated" in resp_unauth.json()["detail"]

    # 2. Authenticated request with valid key returns 404 Gateway disabled
    resp_auth = client.post(
        "/v1/chat/completions",
        json=payload,
        headers={"X-API-Key": db_keys["valid"]}
    )
    assert resp_auth.status_code == 404
    assert "Gateway disabled" in resp_auth.json()["detail"]


def test_gateway_missing_api_key_returns_401(enable_gateway):
    """Requests without tenant credentials must return 401 Not authenticated."""
    payload = {
        "model": "gpt-4o-mini",
        "messages": [{"role": "user", "content": "Hello without key"}]
    }
    resp = client.post("/v1/chat/completions", json=payload)
    assert resp.status_code == 401
    assert "Not authenticated" in resp.json()["detail"]


def test_gateway_invalid_api_key_returns_403(enable_gateway):
    """Requests with unrecognized API key in X-API-Key or X-AgentFuse-Key must return 403."""
    payload = {
        "model": "gpt-4o-mini",
        "messages": [{"role": "user", "content": "Hello with invalid key"}]
    }
    bogus_key = f"af_live_bogus_{uuid.uuid4().hex}"

    # Via X-API-Key
    resp1 = client.post("/v1/chat/completions", json=payload, headers={"X-API-Key": bogus_key})
    assert resp1.status_code == 403
    assert "Invalid API Key" in resp1.json()["detail"]

    # Via X-AgentFuse-Key
    resp2 = client.post("/v1/chat/completions", json=payload, headers={"X-AgentFuse-Key": bogus_key})
    assert resp2.status_code == 403
    assert "Invalid API Key" in resp2.json()["detail"]


def test_gateway_revoked_api_key_returns_403(enable_gateway, db_keys):
    """Requests with revoked API key must return 403 API Key is revoked."""
    payload = {
        "model": "gpt-4o-mini",
        "messages": [{"role": "user", "content": "Hello with revoked key"}]
    }
    revoked = db_keys["revoked"]

    # Via X-API-Key
    resp1 = client.post("/v1/chat/completions", json=payload, headers={"X-API-Key": revoked})
    assert resp1.status_code == 403
    assert "API Key is revoked" in resp1.json()["detail"]

    # Via X-AgentFuse-Key
    resp2 = client.post("/v1/chat/completions", json=payload, headers={"X-AgentFuse-Key": revoked})
    assert resp2.status_code == 403
    assert "API Key is revoked" in resp2.json()["detail"]


def test_gateway_upstream_bearer_key_separation(enable_gateway, db_keys):
    """Verify upstream provider Bearer key (BYOK) is separate from AgentFuse tenant key.
    - Upstream Bearer key alone does NOT authenticate the AgentFuse tenant (returns 401).
    - Upstream Bearer key + AgentFuse key succeeds (200).
    """
    payload = {
        "model": "gpt-4o-mini",
        "messages": [{"role": "user", "content": "Calculate quarterly churn."}]
    }
    upstream_bearer = "Bearer mock-openai-sk-byok-secret-12345"

    # Upstream Bearer alone without AgentFuse key -> 401
    resp_bearer_only = client.post(
        "/v1/chat/completions",
        json=payload,
        headers={"Authorization": upstream_bearer}
    )
    assert resp_bearer_only.status_code == 401
    assert "Not authenticated" in resp_bearer_only.json()["detail"]

    # Upstream Bearer WITH AgentFuse key -> 200
    resp_both = client.post(
        "/v1/chat/completions",
        json=payload,
        headers={
            "Authorization": upstream_bearer,
            "X-AgentFuse-Key": db_keys["valid"],
            "X-Agent-ID": "analyst-agent",
            "X-Run-ID": f"run-test-{uuid.uuid4().hex[:6]}"
        }
    )
    assert resp_both.status_code == 200
    data = resp_both.json()
    assert "choices" in data
    assert data["agentfuse"]["status"] == "PASSED_CIRCUIT_BREAKER"


def test_gateway_chat_completion_normal_with_x_api_key(enable_gateway, db_keys):
    """Valid tenant authenticated via X-API-Key succeeds."""
    payload = {
        "model": "gpt-4o-mini",
        "messages": [
            {"role": "user", "content": "Calculate the projected EBITDA for Q3."}
        ]
    }
    headers = {
        "X-API-Key": db_keys["valid"],
        "X-Agent-ID": "test-financial-analyst",
        "X-Run-ID": f"run-test-gw-{uuid.uuid4().hex[:6]}"
    }
    resp = client.post("/v1/chat/completions", json=payload, headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert "choices" in data
    assert "agentfuse" in data
    assert data["agentfuse"]["status"] == "PASSED_CIRCUIT_BREAKER"


def test_gateway_chat_completion_normal_with_x_agentfuse_key(enable_gateway, db_keys):
    """Valid tenant authenticated via X-AgentFuse-Key succeeds."""
    payload = {
        "model": "gpt-4o-mini",
        "messages": [
            {"role": "user", "content": "Calculate the projected EBITDA for Q4."}
        ]
    }
    headers = {
        "X-AgentFuse-Key": db_keys["valid"],
        "X-Agent-ID": "test-financial-analyst",
        "X-Run-ID": f"run-test-gw-{uuid.uuid4().hex[:6]}"
    }
    resp = client.post("/v1/chat/completions", json=payload, headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert "choices" in data
    assert "agentfuse" in data
    assert data["agentfuse"]["status"] == "PASSED_CIRCUIT_BREAKER"


def test_gateway_stuck_loop_circuit_breaker(enable_gateway, db_keys):
    """Preserves stuck-loop circuit breaker behavior: 3 identical queries pass, 4th trips 429."""
    run_id = f"run-test-loop-{uuid.uuid4().hex[:6]}"
    payload = {
        "model": "gpt-4o-mini",
        "messages": [
            {"role": "user", "content": f"Exact repeated failing query to database {run_id}."}
        ]
    }
    headers = {
        "X-API-Key": db_keys["valid"],
        "X-Agent-ID": "test-looping-agent",
        "X-Run-ID": run_id
    }

    # 3 repetitions pass
    for _ in range(3):
        r = client.post("/v1/chat/completions", json=payload, headers=headers)
        assert r.status_code == 200

    # 4th repetition trips the circuit breaker
    r_tripped = client.post("/v1/chat/completions", json=payload, headers=headers)
    assert r_tripped.status_code == 429
    err = r_tripped.json()["error"]
    assert err["code"] == "STUCK_LOOP_TRIPPED"
    assert "Circuit Breaker Engaged" in err["message"]
    assert "suggested_action" in err


def test_gateway_budget_ceiling_enforcement(enable_gateway, db_keys):
    """Preserves budget ceiling enforcement when cumulative cost reaches max budget."""
    run_id = f"run-test-budget-{uuid.uuid4().hex[:6]}"
    payload = {
        "model": "gpt-4o-mini",
        "messages": [
            {"role": "user", "content": "Compute heavy analysis."}
        ]
    }
    headers = {
        "X-API-Key": db_keys["valid"],
        "X-Agent-ID": "test-budget-agent",
        "X-Run-ID": run_id,
        "X-Max-Budget": "0.000000001"  # Impose ultra-low budget
    }

    # 1st call executes and accumulates cost > 0.000000001
    r1 = client.post("/v1/chat/completions", json=payload, headers=headers)
    assert r1.status_code == 200

    # 2nd call breaches the budget ceiling
    r2 = client.post("/v1/chat/completions", json=payload, headers=headers)
    assert r2.status_code == 429
    err = r2.json()["error"]
    assert err["code"] == "BUDGET_EXCEEDED"
    assert "Budget Ceiling Breach" in err["message"]

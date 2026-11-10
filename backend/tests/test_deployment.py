import pytest
from sqlalchemy.engine import make_url

from backend.app.database import configured_database_url
from backend.app.deployment import setup_key, trusted_origins


def test_cloud_rejects_missing_database_and_sqlite(monkeypatch):
    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.delenv("POSTGRES_URL", raising=False)
    with pytest.raises(RuntimeError, match="PostgreSQL"):
        configured_database_url()
    monkeypatch.setenv("DATABASE_URL", "sqlite:////tmp/not-persistent.db")
    with pytest.raises(RuntimeError, match="PostgreSQL persistente"):
        configured_database_url()


def test_postgres_uses_psycopg_and_requires_encryption_in_cloud(monkeypatch):
    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.setenv("DATABASE_URL", "postgres://app:example@db.example.com/nexo")
    url = make_url(configured_database_url())
    assert url.drivername == "postgresql+psycopg"
    assert url.query["sslmode"] == "require"
    assert url.password == "example"
    monkeypatch.setenv(
        "DATABASE_URL", "postgresql://app:example@db.example.com/nexo?sslmode=disable"
    )
    with pytest.raises(RuntimeError, match="TLS"):
        configured_database_url()


def test_postgres_integration_variable_is_supported(monkeypatch):
    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.setenv(
        "POSTGRES_URL", "postgresql://app:example@db.example.com/nexo?sslmode=require"
    )
    assert make_url(configured_database_url()).get_backend_name() == "postgresql"


def test_trusts_only_exact_vercel_hostnames_and_explicit_domains(monkeypatch):
    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.setenv("VERCEL_URL", "nexo-abc-team.vercel.app")
    monkeypatch.setenv("VERCEL_PROJECT_PRODUCTION_URL", "nexo.vercel.app")
    monkeypatch.setenv("PUBLIC_APP_URL", "https://permisos.example.com/")
    allowed = trusted_origins()
    assert "https://nexo-abc-team.vercel.app" in allowed
    assert "https://nexo.vercel.app" in allowed
    assert "https://permisos.example.com" in allowed
    assert "https://other.vercel.app" not in allowed
    assert "https://nexo.vercel.app.attacker.example" not in allowed


def test_cloud_requires_a_strong_initial_setup_key(monkeypatch):
    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.delenv("BOOTSTRAP_TOKEN", raising=False)
    with pytest.raises(RuntimeError, match="BOOTSTRAP_TOKEN"):
        setup_key()
    monkeypatch.setenv("BOOTSTRAP_TOKEN", "short")
    with pytest.raises(RuntimeError, match="32"):
        setup_key()


def test_public_setup_cannot_be_claimed_without_its_private_key(client, monkeypatch):
    key = "a-private-setup-key-for-tests-only-12345"
    monkeypatch.setenv("BOOTSTRAP_TOKEN", key)
    profile = {
        "email": "owner@example.com",
        "full_name": "Owner Test",
        "department": "Operaciones",
        "password": "PasswordDePrueba2026!",
    }
    status = client.get("/api/auth/status").json()
    assert status["setup_required"] is True
    assert status["setup_token_required"] is True
    assert key not in str(status)
    assert client.post("/api/auth/setup", json=profile).status_code == 403
    assert (
        client.post("/api/auth/setup", json={**profile, "setup_token": "wrong"}).status_code == 403
    )
    assert client.get("/api/auth/status").json()["setup_required"] is True
    response = client.post("/api/auth/setup", json={**profile, "setup_token": key})
    assert response.status_code == 201
    assert response.json()["user"]["role"] == "admin"
    assert client.post("/api/auth/setup", json={**profile, "setup_token": key}).status_code == 409

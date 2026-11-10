from datetime import timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.app.hr_models import LeaveRequest, LoginSession, User
from backend.app.main import app
from backend.app.models import utc_now
from backend.app.security import COOKIE_NAME

PASSWORD = "UnaClaveDePrueba2026!"


def profile(email, name="Colaborador de prueba"):
    return {"email": email, "full_name": name, "department": "Operaciones", "password": PASSWORD}


def headers(client):
    return {"X-CSRF-Token": client.get("/api/auth/status").json()["csrf_token"]}


@pytest.fixture
def team(client):
    result = client.post("/api/auth/setup", json=profile("admin@example.com", "Administración"))
    assert result.status_code == 201, result.text
    csrf = headers(client)
    people = []
    with TestClient(app) as first, TestClient(app) as second:
        for person, email in ((first, "ana@example.com"), (second, "luis@example.com")):
            assert person.post("/api/auth/register", json=profile(email)).status_code == 201
            user = next(u for u in client.get("/api/auth/users").json() if u["email"] == email)
            assert (
                client.patch(
                    f"/api/auth/users/{user['id']}", json={"verified": True}, headers=csrf
                ).status_code
                == 200
            )
            assert (
                person.post(
                    "/api/auth/login", json={"email": email, "password": PASSWORD}
                ).status_code
                == 200
            )
            people.append((person, headers(person), user["id"]))
        yield client, csrf, people[0], people[1]


def draft(**kwargs):
    return {
        "kind": "vacation",
        "start_date": "2027-01-10",
        "end_date": "2027-01-12",
        "reason": "Planificación de vacaciones",
        "portion": "full",
        **kwargs,
    }


def submit(person, csrf, **kwargs):
    response = person.post("/api/leaves", json=draft(**kwargs), headers=csrf)
    assert response.status_code == 201, response.text
    return response.json()


def test_setup_and_registration_require_admin_verification(client, database):
    assert client.get("/api/auth/status").json()["setup_required"] is True
    setup = client.post("/api/auth/setup", json=profile("admin@example.com"))
    assert setup.status_code == 201
    assert setup.json()["user"]["role"] == "admin"
    assert setup.json()["user"]["verified"] is True
    assert "httponly" in setup.headers["set-cookie"].lower()
    assert "samesite=lax" in setup.headers["set-cookie"].lower()
    assert client.post("/api/auth/setup", json=profile("other@example.com")).status_code == 409
    assert client.post("/api/auth/register", json=profile("worker@example.com")).status_code == 201
    pending = client.post(
        "/api/auth/login", json={"email": "worker@example.com", "password": PASSWORD}
    )
    assert pending.status_code == 403
    assert "verificación" in pending.json()["detail"]
    users = client.get("/api/auth/users").json()
    assert all("password_hash" not in user for user in users)
    worker = next(user for user in users if user["email"] == "worker@example.com")
    assert (
        client.patch(
            f"/api/auth/users/{worker['id']}", json={"verified": True}, headers=headers(client)
        ).status_code
        == 200
    )
    assert (
        client.post(
            "/api/auth/login", json={"email": "worker@example.com", "password": PASSWORD}
        ).status_code
        == 200
    )
    with Session(database) as session:
        user = session.scalar(select(User).where(User.email == "worker@example.com"))
        assert user.password_hash.startswith("$argon2")
        assert user.password_hash != PASSWORD
        assert all(
            s.token_hash != client.cookies.get(COOKIE_NAME)
            for s in session.scalars(select(LoginSession))
        )


def test_anonymous_and_cross_origin_access_is_blocked(client):
    assert client.get("/api/leaves").status_code == 401
    assert client.get("/api/auth/users").status_code == 401
    assert (
        client.post(
            "/api/auth/setup",
            json=profile("a@example.com"),
            headers={"Origin": "https://untrusted.example"},
        ).status_code
        == 403
    )
    assert client.get("/api/tasks").status_code == 404


def test_csrf_roles_and_ownership_are_enforced(team):
    admin, admin_csrf, (ana, ana_csrf, _), (luis, luis_csrf, _) = team
    assert ana.post("/api/leaves", json=draft()).status_code == 403
    assert (
        ana.post("/api/leaves", json=draft(), headers={"X-CSRF-Token": "wrong"}).status_code == 403
    )
    leave = submit(ana, ana_csrf)
    assert ana.get("/api/auth/users").status_code == 403
    assert luis.get("/api/leaves").json() == []
    assert luis.get(f"/api/leaves/{leave['id']}").status_code == 404
    assert (
        luis.put(f"/api/leaves/{leave['id']}", json=draft(), headers=luis_csrf).status_code == 404
    )
    assert luis.post(f"/api/leaves/{leave['id']}/cancel", headers=luis_csrf).status_code == 404
    assert (
        ana.post(
            f"/api/leaves/{leave['id']}/review", json={"decision": "approved"}, headers=ana_csrf
        ).status_code
        == 403
    )
    assert len(admin.get("/api/leaves").json()) == 1
    assert (
        admin.put(f"/api/leaves/{leave['id']}", json=draft(), headers=admin_csrf).status_code == 403
    )


def test_edit_approve_and_audit_persist(team, database):
    admin, admin_csrf, (ana, ana_csrf, _), _ = team
    leave = submit(ana, ana_csrf)
    assert leave["days"] == 3
    assert (
        ana.put(
            f"/api/leaves/{leave['id']}", json=draft(reason="Motivo actualizado"), headers=ana_csrf
        ).status_code
        == 200
    )
    reviewed = admin.post(
        f"/api/leaves/{leave['id']}/review",
        json={"decision": "approved", "note": "Coordinado con el equipo"},
        headers=admin_csrf,
    )
    assert reviewed.status_code == 200
    assert reviewed.json()["reviewer_name"] == "Administración"
    assert reviewed.json()["status"] == "approved"
    assert ana.put(f"/api/leaves/{leave['id']}", json=draft(), headers=ana_csrf).status_code == 409
    assert ana.post(f"/api/leaves/{leave['id']}/cancel", headers=ana_csrf).status_code == 409
    assert (
        admin.post(
            f"/api/leaves/{leave['id']}/review",
            json={"decision": "rejected", "note": "Segundo intento"},
            headers=admin_csrf,
        ).status_code
        == 409
    )
    detail = ana.get(f"/api/leaves/{leave['id']}").json()
    assert [event["action"] for event in detail["events"]] == ["created", "edited", "approved"]
    with Session(database) as session:
        assert session.get(LeaveRequest, leave["id"]).status == "approved"


def test_overlap_cancellation_and_half_days(team):
    _, _, (ana, csrf, _), _ = team
    leave = submit(ana, csrf)
    assert ana.post("/api/leaves", json=draft(), headers=csrf).status_code == 409
    assert ana.post(f"/api/leaves/{leave['id']}/cancel", headers=csrf).status_code == 200
    assert ana.post(f"/api/leaves/{leave['id']}/cancel", headers=csrf).status_code == 409
    assert submit(ana, csrf, end_date="2027-01-10", portion="morning")["days"] == 0.5
    assert (
        ana.post(
            "/api/leaves", json=draft(end_date="2027-01-10", portion="morning"), headers=csrf
        ).status_code
        == 409
    )
    assert submit(ana, csrf, end_date="2027-01-10", portion="afternoon")["days"] == 0.5
    assert (
        ana.post("/api/leaves", json=draft(end_date="2027-01-10"), headers=csrf).status_code == 409
    )


def test_rejection_requires_reason_and_self_approval_is_blocked(team):
    admin, csrf, (ana, ana_csrf, _), _ = team
    own = submit(admin, csrf)
    assert (
        admin.post(
            f"/api/leaves/{own['id']}/review", json={"decision": "approved"}, headers=csrf
        ).status_code
        == 403
    )
    employee = submit(ana, ana_csrf)
    assert (
        admin.post(
            f"/api/leaves/{employee['id']}/review", json={"decision": "rejected"}, headers=csrf
        ).status_code
        == 422
    )
    result = admin.post(
        f"/api/leaves/{employee['id']}/review",
        json={"decision": "rejected", "note": "Reprogramar con el equipo"},
        headers=csrf,
    )
    assert result.status_code == 200
    assert result.json()["review_note"] == "Reprogramar con el equipo"
    assert submit(ana, ana_csrf)["status"] == "pending"


def test_disable_account_revokes_sessions_and_self_permissions_are_protected(team):
    admin, csrf, (ana, _, ana_id), _ = team
    own_id = admin.get("/api/auth/status").json()["user"]["id"]
    assert (
        admin.patch(f"/api/auth/users/{own_id}", json={"active": False}, headers=csrf).status_code
        == 409
    )
    assert (
        admin.patch(f"/api/auth/users/{ana_id}", json={"active": False}, headers=csrf).status_code
        == 200
    )
    assert ana.get("/api/leaves").status_code == 401
    assert (
        ana.post(
            "/api/auth/login", json={"email": "ana@example.com", "password": PASSWORD}
        ).status_code
        == 403
    )


def test_password_change_rotates_session_and_logout_revokes(team, database):
    _, _, (ana, csrf, _), _ = team
    old_cookie = ana.cookies.get(COOKIE_NAME)
    changed = ana.post(
        "/api/auth/password",
        json={"current_password": PASSWORD, "new_password": "OtraClaveNueva2027!"},
        headers=csrf,
    )
    assert changed.status_code == 200
    assert changed.json()["csrf_token"] != csrf["X-CSRF-Token"]
    assert ana.cookies.get(COOKIE_NAME) != old_cookie
    assert ana.post("/api/auth/logout", headers=headers(ana)).status_code == 204
    assert ana.get("/api/leaves").status_code == 401
    with Session(database) as session:
        assert not list(
            session.scalars(
                select(LoginSession).where(LoginSession.user_id == changed.json()["user"]["id"])
            )
        )


def test_expired_session_is_rejected(team, database):
    _, _, (ana, _, ana_id), _ = team
    with Session(database) as session:
        for identity in session.scalars(select(LoginSession).where(LoginSession.user_id == ana_id)):
            identity.expires_at = utc_now() - timedelta(seconds=1)
        session.commit()
    assert ana.get("/api/leaves").status_code == 401


def test_rate_limit_and_invalid_registration(client):
    client.post("/api/auth/setup", json=profile("admin@example.com"))
    for _ in range(5):
        assert (
            client.post(
                "/api/auth/login", json={"email": "admin@example.com", "password": "wrong"}
            ).status_code
            == 401
        )
    assert (
        client.post(
            "/api/auth/login", json={"email": "admin@example.com", "password": PASSWORD}
        ).status_code
        == 429
    )
    assert client.post("/api/auth/register", json=profile("bad-email")).status_code == 422
    assert (
        client.post(
            "/api/auth/register", json={**profile("a@example.com"), "role": "admin"}
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/auth/register", json={**profile("a@example.com"), "password": "short"}
        ).status_code
        == 422
    )


@pytest.mark.parametrize(
    "change",
    [
        {"end_date": "2027-01-01"},
        {"kind": "invalid"},
        {"reason": " "},
        {"portion": "morning"},
        {"end_date": "2029-01-12"},
        {"user_id": 1},
        {"status": "approved"},
        {"start_date": "2027-02-30"},
    ],
)
def test_invalid_leave_does_not_persist(team, change):
    _, _, (ana, csrf, _), _ = team
    assert ana.post("/api/leaves", json=draft(**change), headers=csrf).status_code == 422
    assert ana.get("/api/leaves").json() == []

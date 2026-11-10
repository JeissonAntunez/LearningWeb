import hashlib
import os
import secrets
from datetime import UTC, timedelta
from typing import Annotated

from fastapi import Depends, HTTPException, Request, Response
from pwdlib import PasswordHash
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from .database import get_session
from .deployment import is_cloud
from .hr_models import LoginSession, User
from .hr_schemas import AuthStatus, UserRead
from .models import utc_now

passwords = PasswordHash.recommended()
DUMMY_HASH = passwords.hash(secrets.token_urlsafe(32))
COOKIE_NAME = "portal_session"
SESSION_SECONDS = 12 * 60 * 60
Database = Annotated[Session, Depends(get_session)]


def digest(value: str) -> str:
    return hashlib.sha256(value.encode()).hexdigest()


def lookup_session(request: Request, db: Session) -> LoginSession | None:
    token = request.cookies.get(COOKIE_NAME)
    if not token:
        return None
    session = db.scalar(
        select(LoginSession).where(
            LoginSession.token_hash == digest(token), LoginSession.expires_at > utc_now()
        )
    )
    if not session or not session.user.active or not session.user.verified:
        return None
    return session


def authenticated(request: Request, db: Database) -> LoginSession:
    session = lookup_session(request, db)
    if session is None:
        raise HTTPException(401, "Tu sesión terminó. Inicia sesión para continuar.")
    return session


Identity = Annotated[LoginSession, Depends(authenticated)]


def current_user(identity: Identity) -> User:
    return identity.user


def csrf_user(request: Request, identity: Identity) -> User:
    token = request.headers.get("X-CSRF-Token", "")
    if not secrets.compare_digest(token, identity.csrf_token):
        raise HTTPException(403, "La verificación de la sesión falló. Recarga la página.")
    return identity.user


CurrentUser = Annotated[User, Depends(current_user)]
Writer = Annotated[User, Depends(csrf_user)]


def admin_user(user: CurrentUser) -> User:
    if user.role != "admin":
        raise HTTPException(403, "Esta acción requiere permisos de administrador.")
    return user


def admin_writer(user: Writer) -> User:
    if user.role != "admin":
        raise HTTPException(403, "Esta acción requiere permisos de administrador.")
    return user


Admin = Annotated[User, Depends(admin_user)]
AdminWriter = Annotated[User, Depends(admin_writer)]


def issue_session(user: User, response: Response, db: Session) -> AuthStatus:
    raw_token = secrets.token_urlsafe(32)
    csrf_token = secrets.token_hex(32)
    db.execute(delete(LoginSession).where(LoginSession.expires_at <= utc_now()))
    db.add(
        LoginSession(
            token_hash=digest(raw_token),
            csrf_token=csrf_token,
            user_id=user.id,
            expires_at=utc_now() + timedelta(seconds=SESSION_SECONDS),
        )
    )
    db.commit()
    response.set_cookie(
        COOKIE_NAME,
        raw_token,
        max_age=SESSION_SECONDS,
        httponly=True,
        secure=is_cloud() or os.getenv("COOKIE_SECURE", "false").lower() == "true",
        samesite="lax",
        path="/",
    )
    return AuthStatus(user=UserRead.model_validate(user), csrf_token=csrf_token)


def is_recent(value) -> bool:
    return utc_now() - value.replace(tzinfo=UTC) < timedelta(minutes=15)

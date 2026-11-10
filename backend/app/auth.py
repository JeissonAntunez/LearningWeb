import secrets

from fastapi import APIRouter, HTTPException, Request, Response
from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError

from .deployment import setup_key
from .hr_models import Bootstrap, LoginAttempt, LoginSession, User
from .hr_schemas import (
    AuthStatus,
    Login,
    PasswordChange,
    Registration,
    SetupRegistration,
    UserRead,
    UserUpdate,
)
from .models import utc_now
from .security import (
    COOKIE_NAME,
    DUMMY_HASH,
    Admin,
    AdminWriter,
    Database,
    Writer,
    digest,
    is_recent,
    issue_session,
    lookup_session,
    passwords,
)

router = APIRouter(prefix="/api/auth", tags=["Usuarios y acceso"])


def has_users(db) -> bool:
    return bool(db.scalar(select(func.count(User.id))))


def new_user(payload: Registration, **kwargs) -> User:
    return User(
        email=str(payload.email).lower(),
        full_name=payload.full_name.strip(),
        department=payload.department.strip(),
        password_hash=passwords.hash(payload.password),
        **kwargs,
    )


@router.get("/status", response_model=AuthStatus)
def auth_status(request: Request, db: Database):
    identity = lookup_session(request, db)
    if identity:
        return AuthStatus(
            user=UserRead.model_validate(identity.user), csrf_token=identity.csrf_token
        )
    needs_setup = not has_users(db)
    return AuthStatus(
        setup_required=needs_setup, setup_token_required=needs_setup and bool(setup_key())
    )


@router.post("/setup", response_model=AuthStatus, status_code=201)
def setup(payload: SetupRegistration, response: Response, db: Database):
    if has_users(db):
        raise HTTPException(409, "La cuenta administradora inicial ya fue creada.")
    key = setup_key()
    if key and not secrets.compare_digest(payload.setup_token or "", key):
        raise HTTPException(403, "La clave de configuración inicial no es correcta.")
    # La clave única hace que dos solicitudes simultáneas no creen dos administradores iniciales.
    db.add(Bootstrap(id=1))
    user = new_user(payload, role="admin", verified=True)
    db.add(user)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise HTTPException(409, "La configuración inicial ya se completó.") from error
    db.refresh(user)
    return issue_session(user, response, db)


@router.post("/register", status_code=201)
def register(payload: Registration, db: Database):
    if not has_users(db):
        raise HTTPException(409, "Primero debe configurarse la cuenta administradora.")
    user = new_user(payload, role="employee", verified=False)
    db.add(user)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise HTTPException(409, "Ya existe una cuenta con ese correo.") from error
    return {
        "message": "Cuenta registrada. Un administrador debe verificarla antes de que ingreses."
    }


@router.post("/login", response_model=AuthStatus)
def login(payload: Login, request: Request, response: Response, db: Database):
    email = str(payload.email).lower()
    key = digest(f"{request.client.host if request.client else 'local'}:{email}")
    attempt = db.get(LoginAttempt, key)
    if attempt and attempt.failures >= 5 and is_recent(attempt.last_failure):
        raise HTTPException(429, "Demasiados intentos. Vuelve a intentarlo en 15 minutos.")
    user = db.scalar(select(User).where(User.email == email))
    valid = passwords.verify(payload.password, user.password_hash if user else DUMMY_HASH)
    if not user or not valid:
        if attempt is None:
            attempt = LoginAttempt(key=key, failures=0, last_failure=utc_now())
            db.add(attempt)
        attempt.failures = attempt.failures + 1 if is_recent(attempt.last_failure) else 1
        attempt.last_failure = utc_now()
        db.commit()
        raise HTTPException(401, "El correo o la contraseña no son correctos.")
    if not user.active:
        raise HTTPException(403, "Tu cuenta está desactivada. Contacta al administrador.")
    if not user.verified:
        raise HTTPException(403, "Tu cuenta está pendiente de verificación por un administrador.")
    if attempt:
        db.delete(attempt)
    old_token = request.cookies.get(COOKIE_NAME)
    if old_token:
        db.execute(delete(LoginSession).where(LoginSession.token_hash == digest(old_token)))
    return issue_session(user, response, db)


@router.post("/logout", status_code=204)
def logout(request: Request, response: Response, user: Writer, db: Database):
    token = request.cookies.get(COOKIE_NAME, "")
    db.execute(delete(LoginSession).where(LoginSession.token_hash == digest(token)))
    db.commit()
    response.delete_cookie(COOKIE_NAME, path="/")


@router.post("/password", response_model=AuthStatus)
def change_password(payload: PasswordChange, response: Response, user: Writer, db: Database):
    if not passwords.verify(payload.current_password, user.password_hash):
        raise HTTPException(400, "La contraseña actual no es correcta.")
    if payload.new_password == payload.current_password:
        raise HTTPException(422, "Elige una contraseña diferente a la actual.")
    user.password_hash = passwords.hash(payload.new_password)
    db.execute(delete(LoginSession).where(LoginSession.user_id == user.id))
    return issue_session(user, response, db)


@router.get("/users", response_model=list[UserRead])
def list_users(_user: Admin, db: Database):
    return db.scalars(
        select(User).order_by(User.verified, User.created_at.desc(), User.id.desc())
    ).all()


@router.patch("/users/{user_id}", response_model=UserRead)
def manage_user(user_id: int, payload: UserUpdate, actor: AdminWriter, db: Database):
    if user_id == actor.id:
        raise HTTPException(409, "No puedes modificar tus propios permisos de acceso.")
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(404, "El usuario no existe.")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(user, field, value)
    if not user.active or not user.verified:
        db.execute(delete(LoginSession).where(LoginSession.user_id == user.id))
    db.commit()
    db.refresh(user)
    return user

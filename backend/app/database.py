"""Conexión compartida y una sesión independiente por petición."""

import os
from collections.abc import Generator
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import create_engine, event
from sqlalchemy.engine import make_url
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from sqlalchemy.pool import NullPool

from .deployment import is_cloud

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / ".env")
DATA_DIR = ROOT / "backend" / "data"


def configured_database_url() -> str:
    raw = os.getenv("DATABASE_URL") or os.getenv("POSTGRES_URL")
    if not raw:
        if is_cloud():
            raise RuntimeError("Conecta PostgreSQL y configura DATABASE_URL en Vercel.")
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        return f"sqlite:///{(DATA_DIR / 'tasks.db').as_posix()}"
    if raw.startswith("postgres://"):
        raw = raw.replace("postgres://", "postgresql://", 1)
    url = make_url(raw)
    if url.get_backend_name() == "postgresql":
        url = url.set(drivername="postgresql+psycopg")
        if is_cloud():
            if url.query.get("sslmode") not in (None, "require", "verify-ca", "verify-full"):
                raise RuntimeError("La conexión PostgreSQL de Vercel debe usar TLS.")
            if "sslmode" not in url.query:
                url = url.update_query_dict({"sslmode": "require"})
    elif is_cloud():
        raise RuntimeError("Vercel necesita PostgreSQL persistente; no admite esta base local.")
    return url.render_as_string(hide_password=False)


DATABASE_URL = configured_database_url()


class Base(DeclarativeBase):
    pass


def build_engine(url: str):
    sqlite = url.startswith("sqlite")
    postgres = url.startswith("postgresql")
    arguments = {"check_same_thread": False, "timeout": 15} if sqlite else {}
    if postgres:
        arguments = {"connect_timeout": 10, "prepare_threshold": None}
    engine = create_engine(
        url,
        connect_args=arguments,
        pool_pre_ping=True,
        **({"poolclass": NullPool} if is_cloud() and postgres else {}),
    )
    if sqlite:

        @event.listens_for(engine, "connect")
        def configure_sqlite(connection, _record):
            cursor = connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.execute("PRAGMA journal_mode=WAL")
            cursor.close()

    return engine


engine = build_engine(DATABASE_URL)
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False)


def get_session() -> Generator[Session]:
    with SessionLocal() as session:
        yield session

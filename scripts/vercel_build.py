"""Construcción única de frontend, comprobación de variables y migraciones."""

import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))


def run(arguments: list[str]) -> None:
    subprocess.run(arguments, cwd=ROOT, check=True)


def main() -> None:
    from backend.app.database import engine
    from backend.app.deployment import is_cloud, setup_key

    if is_cloud():
        if engine.dialect.name != "postgresql":
            raise RuntimeError("La publicación requiere PostgreSQL persistente.")
        setup_key()
        environment = os.getenv("VERCEL_ENV")
        if environment not in {"production", "preview", "development"}:
            raise RuntimeError("No se pudo identificar el entorno de Vercel.")
    npm = "npm.cmd" if sys.platform == "win32" else "npm"
    run([npm, "ci", "--no-audit", "--no-fund"])
    run([npm, "run", "build"])
    # Un único bloqueo transaccional evita migraciones simultáneas contra PostgreSQL.
    from alembic import command
    from alembic.config import Config

    config = Config(str(ROOT / "backend" / "alembic.ini"))
    with engine.begin() as connection:
        if engine.dialect.name == "postgresql":
            connection.exec_driver_sql("SELECT pg_advisory_xact_lock(782921416)")
        config.attributes["connection"] = connection
        command.upgrade(config, "head")
    engine.dispose()


if __name__ == "__main__":
    main()

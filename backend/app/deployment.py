"""Configuración de la publicación, sin depender de la URL de una sola versión."""

import os


def is_cloud() -> bool:
    return os.getenv("VERCEL") == "1"


def setup_key() -> str | None:
    key = os.getenv("BOOTSTRAP_TOKEN", "").strip()
    if is_cloud() and len(key) < 32:
        raise RuntimeError("Configura BOOTSTRAP_TOKEN con al menos 32 caracteres en Vercel.")
    return key or None


def trusted_origins() -> set[str]:
    configured = os.getenv(
        "TRUSTED_ORIGINS",
        "http://127.0.0.1:5173,http://localhost:5173,http://127.0.0.1:8000,"
        "http://localhost:8000,http://127.0.0.1:4173,http://localhost:4173",
    )
    origins = {value.strip().rstrip("/") for value in configured.split(",") if value.strip()}
    public_url = os.getenv("PUBLIC_APP_URL", "").strip().rstrip("/")
    if public_url:
        origins.add(public_url)
    if is_cloud():
        for variable in ("VERCEL_URL", "VERCEL_PROJECT_PRODUCTION_URL"):
            hostname = os.getenv(variable, "").strip().rstrip("/")
            if hostname:
                origins.add(f"https://{hostname}")
    return origins

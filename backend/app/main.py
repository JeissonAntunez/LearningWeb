import logging

from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from .auth import router as auth_router
from .database import ROOT, engine
from .deployment import trusted_origins
from .leaves import router as leaves_router

app = FastAPI(title="People · Permisos y vacaciones", version="2.0.0")
app.include_router(auth_router)
app.include_router(leaves_router)
logger = logging.getLogger(__name__)


@app.middleware("http")
async def browser_security(request: Request, call_next):
    if request.method in {"POST", "PUT", "PATCH", "DELETE"}:
        origin = request.headers.get("origin")
        if origin and origin not in trusted_origins():
            return JSONResponse(status_code=403, content={"detail": "Origen no autorizado."})
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "same-origin"
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


@app.exception_handler(SQLAlchemyError)
async def database_error(_request: Request, exception: SQLAlchemyError):
    logger.error("Error de base de datos", exc_info=exception)
    return JSONResponse(
        status_code=503,
        content={"detail": "No se pudo acceder a la base de datos. Inténtalo de nuevo."},
    )


@app.get("/api/health", tags=["Sistema"])
def health():
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))
    return {"status": "ok"}


@app.get("/", include_in_schema=False)
def frontend():
    index = ROOT / "dist" / "index.html"
    if index.is_file():
        return FileResponse(index)
    return JSONResponse(
        {"detail": "Inicia la interfaz con npm run dev o compila con npm run build."}
    )


if (ROOT / "dist" / "assets").is_dir():
    app.mount("/assets", StaticFiles(directory=ROOT / "dist" / "assets"), name="assets")

# Vercel detecta esta declaración y publica el frontend compilado.
if (ROOT / "dist" / "index.html").is_file():
    app.frontend("/", directory=str(ROOT / "dist"), fallback=None)

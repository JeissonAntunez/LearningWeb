from collections.abc import Generator

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from backend.app.database import ROOT, build_engine, get_session
from backend.app.main import app


@pytest.fixture
def database(tmp_path):
    # Base real en disco y migración real, aisladas de las tareas del usuario.
    engine = build_engine(f"sqlite:///{(tmp_path / 'test.db').as_posix()}")
    config = Config(str(ROOT / "backend" / "alembic.ini"))
    with engine.begin() as connection:
        config.attributes["connection"] = connection
        command.upgrade(config, "head")
    yield engine
    engine.dispose()


@pytest.fixture
def client(database) -> Generator[TestClient]:
    def session_override():
        with Session(database) as session:
            yield session

    app.dependency_overrides[get_session] = session_override
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()

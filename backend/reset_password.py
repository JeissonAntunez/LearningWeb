"""Restablecimiento asistido. Ejecutar con python -m backend.reset_password correo."""

import argparse
from getpass import getpass

from sqlalchemy import delete, select

from .app.database import SessionLocal
from .app.hr_models import LoginSession, User
from .app.security import passwords


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("correo")
    args = parser.parse_args()
    with SessionLocal.begin() as db:
        user = db.scalar(
            select(User).where(User.email == args.correo.strip().lower()).with_for_update()
        )
        if not user:
            raise SystemExit("Cuenta desconocida.")
        value = getpass("Nueva contraseña: ")
        if not 12 <= len(value) <= 128 or not value.strip():
            raise SystemExit("Utiliza entre 12 y 128 caracteres.")
        if value != getpass("Confirma la contraseña: "):
            raise SystemExit("Las contraseñas no coinciden.")
        user.password_hash = passwords.hash(value)
        db.execute(delete(LoginSession).where(LoginSession.user_id == user.id))
    print("Contraseña actualizada y sesiones anteriores revocadas.")


if __name__ == "__main__":
    main()

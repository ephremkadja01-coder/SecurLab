import asyncio
import getpass
import sys

from sqlalchemy import select

from app.db import SessionLocal
from app.models import User
from app.security import hash_password


async def create_admin() -> None:
    email = input("Admin email: ").strip().lower()
    username = input("Admin username: ").strip()
    password = getpass.getpass("Password (12+ chars): ")
    if len(password) < 12:
        raise SystemExit("Le mot de passe doit contenir au moins 12 caractères.")
    async with SessionLocal() as db:
        existing = await db.scalar(select(User).where((User.email == email) | (User.username == username)))
        if existing:
            raise SystemExit("Cette adresse ou ce pseudo existe déjà.")
        db.add(User(email=email, username=username, password_hash=hash_password(password), is_admin=True))
        await db.commit()
    print("Administrateur créé.")


if __name__ == "__main__" and len(sys.argv) == 2 and sys.argv[1] == "create-admin":
    asyncio.run(create_admin())
else:
    raise SystemExit("Usage: python -m app.cli create-admin")

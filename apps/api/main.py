"""SecurLab Core API entry point."""

from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from auth import create_access_token, get_current_user, hash_password, verify_password
from database import Base, engine, get_db
from models import User
from schemas import TokenResponse, UserCreate, UserLogin, UserResponse


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Bootstrap fresh installs; use Alembic migrations for schema changes.
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="SecurLab Core API",
    description="API de gestion des utilisateurs, scores et orchestration des labs.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def read_root():
    return {"message": "Bienvenue sur l'API SecurLab"}


@app.get("/health")
def health_check():
    return {"status": "ok", "service": "core-api", "version": "1.0.0"}


@app.post("/api/v1/auth/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(request: UserCreate, db: Session = Depends(get_db)):
    email = str(request.email).lower()
    username = request.username
    existing = db.scalar(select(User).where((User.email == email) | (User.username == username)))
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email ou nom d'utilisateur déjà utilisé")

    user = User(email=email, username=username, hashed_password=hash_password(request.password))
    db.add(user)
    try:
        db.commit()
        db.refresh(user)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email ou nom d'utilisateur déjà utilisé")
    return user


@app.post("/api/v1/auth/login", response_model=TokenResponse)
def login(request: UserLogin, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == str(request.email).lower()))
    if user is None or not verify_password(request.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email ou mot de passe incorrect",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Compte désactivé")
    return TokenResponse(access_token=create_access_token(str(user.id)))


@app.get("/api/v1/users/me", response_model=UserResponse)
def read_current_user(current_user: User = Depends(get_current_user)):
    return current_user

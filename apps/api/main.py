"""SecurLab Core API entry point."""

import os

import httpx
from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from auth import create_access_token, get_current_user, hash_password, verify_password
from database import get_db
from models import User
from schemas import TokenResponse, UserCreate, UserLogin, UserResponse


app = FastAPI(
    title="SecurLab Core API",
    description="API de gestion des utilisateurs, scores et orchestration des labs.",
    version="1.0.0",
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


@app.get("/readyz")
def readiness_check(db: Session = Depends(get_db)):
    db.execute(select(1))
    return {"status": "ready"}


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


class HintProxyRequest(BaseModel):
    lab_id: str = Field(min_length=1, max_length=100, pattern=r"^[A-Za-z0-9_-]+$")
    user_message: str = Field(min_length=1, max_length=2000)
    hint_level: int = Field(default=1, ge=1, le=3)


@app.post("/api/v1/ai/hint")
async def proxy_ai_hint(request: HintProxyRequest, current_user: User = Depends(get_current_user)):
    service_url = os.getenv("AI_SERVICE_URL", "http://ai-assistant:8000")
    service_token = os.getenv("AI_SERVICE_TOKEN", "")
    if not service_token:
        raise HTTPException(status_code=503, detail="Le service IA n'est pas configuré")
    try:
        async with httpx.AsyncClient(timeout=35) as client:
            response = await client.post(
                f"{service_url.rstrip('/')}/api/v1/ai/hint",
                json={**request.model_dump(), "user_id": str(current_user.id)},
                headers={"Authorization": f"Bearer {service_token}"},
            )
            response.raise_for_status()
            return response.json()
    except httpx.HTTPStatusError as exc:
        raise HTTPException(status_code=exc.response.status_code,
                            detail="Le mentor IA n'a pas pu traiter la demande") from exc
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail="Le service IA est indisponible") from exc

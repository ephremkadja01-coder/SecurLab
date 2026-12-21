import json
import hashlib
import logging
import math
import secrets
import smtplib
from email.message import EmailMessage
from datetime import timedelta
from uuid import UUID

import httpx
from fastapi import APIRouter, BackgroundTasks, Depends, Header, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from app.db import get_db
from app.models import EmailVerification, FlagAttempt, Lab, LabInstance, Solve, User, as_utc, utcnow
from app.orchestrator import get_orchestrator
from app.schemas import (
    FlagSubmitIn, FlagSubmitOut, HintIn, InstanceOut, LabOut, LoginIn,
    LabAdminIn, PlanUpdateIn, ProfileUpdateIn, RecommendationOut, RegisterIn, RegisterOut,
    ResendVerificationIn, SolveOut, TokenOut, UserOut, VerifyEmailIn,
)
from app.security import (
    compare_flag, create_access_token, current_user, flag_digest, hash_password,
    issue_flag, verify_password, admin_user,
)

router = APIRouter()
settings = get_settings()
logger = logging.getLogger(__name__)


def send_verification_email(to_email: str, token: str) -> None:
    message = EmailMessage()
    message["Subject"] = "Vérifie ton adresse e-mail SecurLab"
    message["From"] = settings.smtp_from_email
    message["To"] = to_email
    message.set_content(
        "Pour vérifier ton adresse e-mail SecurLab, ouvre ce lien :\n"
        f"{settings.public_api_url.rstrip('/')}/api/v1/auth/verify-email?token={token}\n\n"
        "Ce lien expire dans 30 minutes. Si tu n'as pas créé de compte, ignore ce message."
    )
    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10) as smtp:
            smtp.starttls()
            if settings.smtp_username:
                smtp.login(settings.smtp_username, settings.smtp_password)
            smtp.send_message(message)
    except Exception:
        # Never log the verification token or email address.
        logger.error("Email verification delivery failed")


async def create_verification(db: AsyncSession, user: User, background_tasks: BackgroundTasks) -> None:
    previous = (await db.scalars(select(EmailVerification).where(
        EmailVerification.user_id == user.id, EmailVerification.used_at.is_(None)))).all()
    for record in previous:
        record.used_at = utcnow()
    raw_token = secrets.token_urlsafe(48)
    db.add(EmailVerification(user_id=user.id, token_digest=hashlib.sha256(raw_token.encode()).hexdigest(),
                             expires_at=utcnow() + timedelta(minutes=30)))
    await db.commit()
    background_tasks.add_task(send_verification_email, user.email, raw_token)


def lab_out(lab: Lab) -> LabOut:
    return LabOut(
        id=lab.id, title=lab.title, description=lab.description,
        category=lab.category, difficulty=lab.difficulty, points=lab.points,
        estimated_minutes=lab.estimated_minutes,
        objectives=json.loads(lab.objectives_json),
        prerequisites=json.loads(lab.prerequisites_json),
    )


@router.post("/auth/register", response_model=RegisterOut, status_code=201)
async def register(payload: RegisterIn, background_tasks: BackgroundTasks, db: AsyncSession = Depends(get_db)) -> RegisterOut:
    user = User(email=payload.email.lower(), username=payload.username, password_hash=hash_password(payload.password),
                email_verified=not settings.email_verification_required)
    db.add(user)
    try:
        await db.commit()
        await db.refresh(user)
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(status_code=409, detail="Adresse e-mail ou pseudo déjà utilisé.") from exc
    if settings.email_verification_required:
        await create_verification(db, user, background_tasks)
    return RegisterOut(id=user.id, username=user.username,
                       email_verification_required=settings.email_verification_required,
                       message="Compte créé. Vérifie ton adresse e-mail pour te connecter." if settings.email_verification_required
                       else "Compte créé.")


@router.post("/auth/resend-verification", status_code=202)
async def resend_verification(payload: ResendVerificationIn, background_tasks: BackgroundTasks,
                              db: AsyncSession = Depends(get_db)) -> dict[str, str]:
    user = await db.scalar(select(User).where(User.email == payload.email.lower(), User.is_active.is_(True)))
    if user is not None and not user.email_verified:
        await create_verification(db, user, background_tasks)
    # Same response whether the account exists or not.
    return {"message": "Si un compte non vérifié correspond à cette adresse, un nouvel email a été envoyé."}


@router.post("/auth/verify-email", status_code=204)
async def verify_email(payload: VerifyEmailIn, db: AsyncSession = Depends(get_db)) -> None:
    await apply_email_verification(payload.token, db)


async def apply_email_verification(token: str, db: AsyncSession) -> None:
    digest = hashlib.sha256(token.encode()).hexdigest()
    record = await db.scalar(select(EmailVerification).where(EmailVerification.token_digest == digest,
                                                               EmailVerification.used_at.is_(None)))
    if record is None or as_utc(record.expires_at) <= utcnow():
        raise HTTPException(status_code=400, detail="Lien de vérification invalide ou expiré.")
    user = await db.get(User, record.user_id)
    if user is None or not user.is_active:
        raise HTTPException(status_code=400, detail="Lien de vérification invalide ou expiré.")
    user.email_verified = True
    record.used_at = utcnow()
    await db.commit()


@router.get("/auth/verify-email")
async def verify_email_link(token: str = Query(min_length=32, max_length=128),
                            db: AsyncSession = Depends(get_db)) -> dict[str, str]:
    await apply_email_verification(token, db)
    return {"message": "Adresse e-mail vérifiée. Tu peux maintenant te connecter."}


@router.post("/auth/login", response_model=TokenOut)
async def login(payload: LoginIn, db: AsyncSession = Depends(get_db)) -> TokenOut:
    user = await db.scalar(select(User).where(User.email == payload.email.lower()))
    if user is None or not verify_password(payload.password, user.password_hash) or not user.is_active:
        # Same response for unknown account and incorrect password.
        raise HTTPException(status_code=401, detail="Adresse e-mail ou mot de passe incorrect.", headers={"WWW-Authenticate": "Bearer"})
    if not user.email_verified:
        raise HTTPException(status_code=403, detail="Vérifie ton adresse e-mail avant de te connecter.")
    token, ttl = create_access_token(user.id)
    return TokenOut(access_token=token, expires_in=ttl)


@router.get("/users/me", response_model=UserOut)
async def me(user: User = Depends(current_user)) -> User:
    return user


@router.patch("/users/me", response_model=UserOut)
async def update_profile(payload: ProfileUpdateIn, user: User = Depends(current_user),
                         db: AsyncSession = Depends(get_db)) -> User:
    user.country = payload.country
    user.bio = payload.bio.strip()
    await db.commit()
    await db.refresh(user)
    return user


@router.get("/users/me/solves", response_model=list[SolveOut])
async def solve_history(user: User = Depends(current_user), db: AsyncSession = Depends(get_db)) -> list[SolveOut]:
    rows = (await db.execute(select(Solve, Lab).join(Lab, Solve.lab_id == Lab.id)
                             .where(Solve.user_id == user.id).order_by(Solve.solved_at.desc()).limit(500))).all()
    return [SolveOut(lab_id=solve.lab_id, title=lab.title, category=lab.category,
                     points_awarded=solve.points_awarded, hints_used=solve.hints_used,
                     duration_minutes=solve.duration_minutes, solved_at=solve.solved_at)
            for solve, lab in rows]


@router.get("/labs", response_model=list[LabOut])
async def list_labs(
    category: str | None = Query(default=None, max_length=80),
    difficulty: str | None = Query(default=None, pattern="^(très facile|facile|moyen|difficile)$"),
    search: str | None = Query(default=None, max_length=100),
    db: AsyncSession = Depends(get_db),
) -> list[LabOut]:
    query = select(Lab).where(Lab.published.is_(True))
    if category:
        query = query.where(Lab.category == category)
    if difficulty:
        query = query.where(Lab.difficulty == difficulty)
    if search:
        # Search parameters remain bound values; '%' and '_' are escaped.
        term = search.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        query = query.where(Lab.title.ilike(f"%{term}%", escape="\\"))
    rows = (await db.scalars(query.order_by(Lab.category, Lab.difficulty, Lab.id).limit(100))).all()
    return [lab_out(row) for row in rows]


@router.get("/labs/{lab_id}", response_model=LabOut)
async def get_lab(lab_id: str, db: AsyncSession = Depends(get_db)) -> LabOut:
    lab = await db.scalar(select(Lab).where(Lab.id == lab_id, Lab.published.is_(True)))
    if lab is None:
        raise HTTPException(status_code=404, detail="Lab introuvable.")
    return lab_out(lab)


@router.post("/labs/{lab_id}/start", response_model=InstanceOut, status_code=201)
async def start_lab(lab_id: str, user: User = Depends(current_user), db: AsyncSession = Depends(get_db)) -> InstanceOut:
    # Serialize starts for this account on PostgreSQL so concurrent requests do
    # not both pass the active-instance quota check.
    await db.scalar(select(User).where(User.id == user.id).with_for_update())
    lab = await db.scalar(select(Lab).where(Lab.id == lab_id, Lab.published.is_(True)))
    if lab is None:
        raise HTTPException(status_code=404, detail="Lab introuvable.")
    active = await db.scalar(select(func.count()).select_from(LabInstance).where(
        LabInstance.user_id == user.id, LabInstance.status.in_(["starting", "ready", "cleanup_pending"]),
        LabInstance.expires_at > utcnow(),
    ))
    active_limit = 3 if user.plan == "premium" else 1
    if active and active >= active_limit:
        raise HTTPException(status_code=409, detail=f"Tu as atteint ta limite de {active_limit} lab(s) actif(s).")
    instance_id = __import__("uuid").uuid4()
    flag = issue_flag(instance_id)
    instance = LabInstance(
        id=instance_id, user_id=user.id, lab_id=lab.id, status="starting",
        flag_digest=flag_digest(flag), expires_at=utcnow() + timedelta(minutes=60),
    )
    db.add(instance)
    await db.commit()
    try:
        result = await get_orchestrator().start(instance.id, user.id, lab, flag)
        fresh_instance = await db.get(LabInstance, instance.id)
        fresh_instance.access_url = result.access_url
        fresh_instance.status = "ready"
        await db.commit()
    except Exception:
        await db.rollback()
        try:
            await get_orchestrator().stop(instance.id, user.id, lab)
        except Exception:
            pass
        fresh_instance = await db.get(LabInstance, instance.id)
        if fresh_instance is not None:
            fresh_instance.status = "failed"
            fresh_instance.stopped_at = utcnow()
            await db.commit()
        raise
    instance = fresh_instance
    return InstanceOut(id=instance.id, lab_id=instance.lab_id, status=instance.status,
                       access_url=instance.access_url, expires_at=instance.expires_at)


@router.post("/labs/{lab_id}/stop", response_model=InstanceOut)
async def stop_lab(lab_id: str, user: User = Depends(current_user), db: AsyncSession = Depends(get_db)) -> InstanceOut:
    instance = await db.scalar(select(LabInstance).where(
        LabInstance.lab_id == lab_id, LabInstance.user_id == user.id,
        LabInstance.status.in_(["starting", "ready"]),
    ).order_by(LabInstance.started_at.desc()))
    if instance is None:
        raise HTTPException(status_code=404, detail="Aucun lab actif trouvé.")
    lab = await db.get(Lab, instance.lab_id)
    await get_orchestrator().stop(instance.id, user.id, lab)
    instance.status = "stopped"
    instance.stopped_at = utcnow()
    await db.commit()
    return InstanceOut(id=instance.id, lab_id=instance.lab_id, status=instance.status,
                       access_url=None, expires_at=instance.expires_at)


@router.post("/flags/submit", response_model=FlagSubmitOut)
async def submit_flag(payload: FlagSubmitIn, user: User = Depends(current_user), db: AsyncSession = Depends(get_db)) -> FlagSubmitOut:
    instance = await db.scalar(select(LabInstance).where(
        LabInstance.id == payload.instance_id, LabInstance.user_id == user.id,
    ).with_for_update())
    if instance is None:
        raise HTTPException(status_code=404, detail="Instance introuvable.")
    if instance.status != "ready" or as_utc(instance.expires_at) <= utcnow():
        raise HTTPException(status_code=409, detail="Cette instance n'est plus active.")
    recent_attempts = await db.scalar(select(func.count()).select_from(FlagAttempt).where(
        FlagAttempt.user_id == user.id, FlagAttempt.instance_id == instance.id,
        FlagAttempt.attempted_at >= utcnow() - timedelta(minutes=1),
    ))
    if recent_attempts and recent_attempts >= 10:
        raise HTTPException(status_code=429, detail="Trop de tentatives. Réessaie dans une minute.",
                            headers={"Retry-After": "60"})
    correct = compare_flag(payload.flag, instance.flag_digest)
    db.add(FlagAttempt(user_id=user.id, instance_id=instance.id,
                       candidate_digest=hashlib.sha256(payload.flag.encode()).hexdigest(), correct=correct))
    if not correct:
        await db.commit()
        raise HTTPException(status_code=400, detail="Flag incorrect.")
    already = await db.scalar(select(Solve.id).where(Solve.user_id == user.id, Solve.lab_id == instance.lab_id))
    if already:
        raise HTTPException(status_code=409, detail="Ce lab est déjà validé.")
    lab = await db.get(Lab, instance.lab_id)
    elapsed = max(1, int((utcnow() - as_utc(instance.started_at)).total_seconds() // 60))
    hint_factor = max(0.5, 1.0 - 0.1 * min(instance.hints_used, 5))
    speed_factor = 1.0 + min(0.10, max(0.0, (lab.estimated_minutes - elapsed) / max(lab.estimated_minutes, 1)) * 0.10)
    awarded = max(1, math.floor(lab.points * hint_factor * speed_factor + 0.5))
    db.add(Solve(user_id=user.id, lab_id=lab.id, instance_id=instance.id,
                 points_awarded=awarded, hints_used=instance.hints_used, duration_minutes=elapsed))
    instance.status = "cleanup_pending"
    instance.stopped_at = utcnow()
    try:
        await db.commit()
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(status_code=409, detail="Ce lab est déjà validé.") from exc
    try:
        await get_orchestrator().stop(instance.id, user.id, lab)
        instance.status = "solved"
        await db.commit()
    except Exception:
        # The solve is committed; the cleanup worker retries this state.
        await db.rollback()
    total = await db.scalar(select(func.coalesce(func.sum(Solve.points_awarded), 0)).where(Solve.user_id == user.id))
    return FlagSubmitOut(correct=True, points_awarded=awarded, total_points=int(total or 0), message="Lab validé.")


@router.get("/scoreboard")
async def scoreboard(
    limit: int = Query(default=50, ge=1, le=100),
    period: str = Query(default="all", pattern="^(all|week|month)$"),
    country: str | None = Query(default=None, min_length=2, max_length=2, pattern="^[A-Z]{2}$"),
    db: AsyncSession = Depends(get_db),
) -> list[dict]:
    conditions = [User.is_active.is_(True)]
    if country:
        conditions.append(User.country == country)
    if period == "week":
        conditions.append(Solve.solved_at >= utcnow() - timedelta(days=7))
    elif period == "month":
        conditions.append(Solve.solved_at >= utcnow() - timedelta(days=30))
    rows = (await db.execute(
        select(User.username, func.sum(Solve.points_awarded).label("points"), func.count(Solve.id).label("solves"))
        .join(Solve, Solve.user_id == User.id).where(*conditions)
        .group_by(User.id, User.username).order_by(func.sum(Solve.points_awarded).desc(),
                                                   func.count(Solve.id).desc(), User.username.asc())
        .limit(limit)
    )).all()
    return [{"rank": rank, "username": row.username, "points": int(row.points), "solves": int(row.solves)}
            for rank, row in enumerate(rows, 1)]


@router.post("/ai/hint")
async def ai_hint(payload: HintIn, user: User = Depends(current_user), db: AsyncSession = Depends(get_db)) -> dict:
    instance = await db.scalar(select(LabInstance).where(
        LabInstance.id == payload.instance_id, LabInstance.user_id == user.id,
        LabInstance.status == "ready", LabInstance.expires_at > utcnow(),
    ).with_for_update())
    if instance is None:
        raise HTTPException(status_code=404, detail="Lab actif introuvable.")
    lab = await db.get(Lab, instance.lab_id)
    expected_level = min(instance.hints_used + 1, 3)
    if payload.level != expected_level:
        raise HTTPException(status_code=409, detail=f"Demande d'abord l'indice de niveau {expected_level}.")
    if not settings.ai_service_token:
        raise HTTPException(status_code=503, detail="Le service IA n'est pas configuré.")
    request_data = {
        "user_id": str(user.id), "tier": "premium" if user.plan == "premium" else "free", "language": payload.language,
        "level": payload.level, "message": payload.message,
        "context": {"lab_id": lab.id, "title": lab.title, "category": lab.category,
                    "objectives": json.loads(lab.objectives_json), "difficulty": lab.difficulty, "solved": False},
    }
    try:
        async with httpx.AsyncClient(timeout=25) as client:
            response = await client.post(f"{settings.ai_service_url}/v1/hints", json=request_data,
                                         headers={"Authorization": f"Bearer {settings.ai_service_token}"})
            response.raise_for_status()
            data = response.json()
    except httpx.HTTPStatusError as exc:
        raise HTTPException(status_code=exc.response.status_code, detail="La requête au mentor IA a échoué.") from exc
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail="Le service IA est momentanément indisponible.") from exc
    instance.hints_used += 1
    await db.commit()
    return data


@router.get("/users/me/recommendations", response_model=RecommendationOut)
async def recommendations(user: User = Depends(current_user), db: AsyncSession = Depends(get_db)) -> RecommendationOut:
    labs = (await db.scalars(select(Lab).where(Lab.published.is_(True)))).all()
    solves = (await db.execute(select(Solve, Lab).join(Lab, Solve.lab_id == Lab.id).where(Solve.user_id == user.id))).all()
    active_ids = set((await db.scalars(select(LabInstance.lab_id).where(
        LabInstance.user_id == user.id, LabInstance.status.in_(["starting", "ready"]),
        LabInstance.expires_at > utcnow(),
    ))).all())
    request_data = {
        "user_id": str(user.id), "language": "fr", "limit": 3,
        "catalog": [{"lab_id": lab.id, "title": lab.title, "category": lab.category,
                     "difficulty": lab.difficulty, "estimated_minutes": lab.estimated_minutes,
                     "prerequisites": json.loads(lab.prerequisites_json),
                     "objectives": json.loads(lab.objectives_json)} for lab in labs if lab.id not in active_ids],
        "progress": [{"lab_id": solve.lab_id, "category": lab.category, "difficulty": lab.difficulty,
                      "solved": True, "hints_used": solve.hints_used,
                      "duration_minutes": solve.duration_minutes} for solve, lab in solves],
    }
    if not settings.ai_service_token:
        raise HTTPException(status_code=503, detail="Le service IA n'est pas configuré.")
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.post(f"{settings.ai_service_url}/v1/recommendations", json=request_data,
                                         headers={"Authorization": f"Bearer {settings.ai_service_token}"})
            response.raise_for_status()
            return RecommendationOut(**response.json())
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail="Les recommandations sont momentanément indisponibles.") from exc


@router.get("/admin/labs", dependencies=[Depends(admin_user)])
async def admin_labs(db: AsyncSession = Depends(get_db)) -> list[LabOut]:
    rows = (await db.scalars(select(Lab).order_by(Lab.id))).all()
    return [lab_out(lab) for lab in rows]


@router.put("/admin/labs/{lab_id}", response_model=LabOut)
async def upsert_lab(
    lab_id: str,
    payload: LabAdminIn,
    _: User = Depends(admin_user),
    db: AsyncSession = Depends(get_db),
) -> LabOut:
    if lab_id != payload.id:
        raise HTTPException(status_code=422, detail="L'identifiant de l'URL et du lab doit correspondre.")
    if payload.published and settings.environment == "production" and "@sha256:" not in payload.image:
        raise HTTPException(status_code=422, detail="En production, publie l'image par digest SHA-256 immuable.")
    missing = [required for required in payload.prerequisites if await db.get(Lab, required) is None]
    if missing:
        raise HTTPException(status_code=422, detail="Un ou plusieurs prérequis ne correspondent pas à un lab existant.")
    all_labs = (await db.scalars(select(Lab))).all()
    prerequisite_map = {item.id: json.loads(item.prerequisites_json) for item in all_labs}
    prerequisite_map[lab_id] = payload.prerequisites
    pending = list(payload.prerequisites)
    visited: set[str] = set()
    while pending:
        prerequisite = pending.pop()
        if prerequisite == lab_id:
            raise HTTPException(status_code=422, detail="Les prérequis ne peuvent pas former de cycle.")
        if prerequisite not in visited:
            visited.add(prerequisite)
            pending.extend(prerequisite_map.get(prerequisite, []))
    lab = await db.get(Lab, lab_id)
    if lab is None:
        lab = Lab(id=lab_id)
        db.add(lab)
    lab.title = payload.title
    lab.description = payload.description
    lab.category = payload.category
    lab.difficulty = payload.difficulty
    lab.points = payload.points
    lab.estimated_minutes = payload.estimated_minutes
    lab.image = payload.image
    lab.objectives_json = json.dumps(payload.objectives, ensure_ascii=False)
    lab.prerequisites_json = json.dumps(payload.prerequisites)
    lab.published = payload.published
    await db.commit()
    await db.refresh(lab)
    return lab_out(lab)


@router.patch("/admin/users/{user_id}/plan", response_model=UserOut)
async def update_user_plan(
    user_id: UUID,
    payload: PlanUpdateIn,
    _: User = Depends(admin_user),
    db: AsyncSession = Depends(get_db),
) -> User:
    user = await db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="Utilisateur introuvable.")
    user.plan = payload.plan
    await db.commit()
    await db.refresh(user)
    return user

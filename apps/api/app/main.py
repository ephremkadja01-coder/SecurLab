from contextlib import asynccontextmanager
import asyncio
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi import Request
from fastapi.responses import JSONResponse
from sqlalchemy import text
from time import monotonic
from collections import defaultdict, deque
from redis.asyncio import Redis

from app.config import get_settings
from app.db import Base, engine
from app import models  # noqa: F401 - register ORM tables with Base metadata
from app.routers import router
from app.models import Lab, LabInstance, utcnow
from app.orchestrator import get_orchestrator
from app.db import SessionLocal
from sqlalchemy import or_, select

settings = get_settings()
_local_requests: dict[str, deque[float]] = defaultdict(deque)
logger = logging.getLogger(__name__)


async def expire_instances() -> None:
    while True:
        await asyncio.sleep(30)
        try:
            async with SessionLocal() as session:
                expired = (await session.scalars(select(LabInstance).where(or_(
                    (LabInstance.status.in_(["starting", "ready"]) & (LabInstance.expires_at <= utcnow())),
                    LabInstance.status == "cleanup_pending",
                )).order_by(LabInstance.expires_at).limit(50).with_for_update(skip_locked=True))).all()
                for instance in expired:
                    lab = await session.get(Lab, instance.lab_id)
                    try:
                        await get_orchestrator().stop(instance.id, instance.user_id, lab)
                        instance.status = "solved" if instance.status == "cleanup_pending" else "expired"
                        instance.stopped_at = utcnow()
                    except Exception:
                        logger.error("Expired lab cleanup failed; will retry")
                await session.commit()
        except asyncio.CancelledError:
            raise
        except Exception:
            logger.exception("Expired lab cleanup iteration failed")


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Schema creation is a development convenience only. Deployments use Alembic.
    if settings.environment == "development":
        async with engine.begin() as connection:
            await connection.run_sync(Base.metadata.create_all)
    redis_client = Redis.from_url(settings.redis_url, decode_responses=True) if settings.redis_url else None
    app.state.redis = redis_client
    cleanup_task = asyncio.create_task(expire_instances())
    yield
    cleanup_task.cancel()
    try:
        await cleanup_task
    except asyncio.CancelledError:
        pass
    if redis_client:
        await redis_client.aclose()
    await engine.dispose()


app = FastAPI(
    title="SecurLab Core API",
    version="1.0.0",
    description="API centrale SecurLab : comptes, labs, flags, score et accès IA.",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)
app.include_router(router, prefix="/api/v1")


@app.middleware("http")
async def rate_limit(request: Request, call_next):
    if request.url.path in {"/healthz", "/readyz"} or request.url.path.startswith("/docs") or request.url.path == "/openapi.json":
        return await call_next(request)
    address = request.client.host if request.client else "unknown"
    bucket = address
    try:
        redis_client = getattr(request.app.state, "redis", None)
        if redis_client:
            key = f"securlab:rate:{address}:{int(__import__('time').time() // 60)}"
            count = await redis_client.incr(key)
            if count == 1:
                await redis_client.expire(key, 65)
        else:
            now = monotonic()
            events = _local_requests[bucket]
            while events and events[0] <= now - 60:
                events.popleft()
            events.append(now)
            count = len(events)
        if count > settings.rate_limit_per_minute:
            return JSONResponse(status_code=429, content={"detail": "Trop de requêtes. Réessaie dans une minute."},
                                headers={"Retry-After": "60"})
    except Exception:
        if settings.environment == "production":
            return JSONResponse(status_code=503, content={"detail": "Rate limiter indisponible."})
    return await call_next(request)


@app.get("/healthz", tags=["health"])
async def healthz() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/readyz", tags=["health"])
async def readyz() -> dict[str, str]:
    async with engine.connect() as connection:
        await connection.execute(text("SELECT 1"))
    redis_client = getattr(app.state, "redis", None)
    if redis_client:
        await redis_client.ping()
    return {"status": "ready"}

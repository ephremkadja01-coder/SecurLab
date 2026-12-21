from functools import lru_cache
from typing import Literal

from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "SecurLab API"
    environment: str = Field(default="development", validation_alias=AliasChoices("APP_ENV", "ENVIRONMENT"))
    database_url: str = "sqlite+aiosqlite:///./securlab.db"
    jwt_secret_key: str = ""
    jwt_algorithm: Literal["HS256", "HS384", "HS512"] = "HS256"
    access_token_minutes: int = 30
    flag_secret_key: str = ""
    ai_service_url: str = "http://ai-assistant:8000"
    ai_service_token: str = ""
    ai_free_daily_quota: int = 20
    redis_url: str = ""
    cors_origins: list[str] = ["http://localhost:3000"]
    rate_limit_per_minute: int = 60
    lab_orchestrator: str = "disabled"
    lab_base_url: str = "http://localhost:9000"
    k8s_namespace: str = "securlab-labs"
    lab_domain: str = "labs.securlab.local"
    ingress_namespace: str = "ingress-nginx"
    lab_tls_cluster_issuer: str = "letsencrypt-prod"
    email_verification_required: bool = False
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: str = ""
    smtp_from_email: str = ""
    public_api_url: str = "http://localhost:8000"


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    if settings.environment == "production":
        if not settings.database_url.startswith("postgresql+asyncpg://"):
            raise RuntimeError("Production requires PostgreSQL with the asyncpg driver.")
        if len(settings.jwt_secret_key) < 32 or len(settings.flag_secret_key) < 32:
            raise RuntimeError("JWT_SECRET_KEY and FLAG_SECRET_KEY must each contain at least 32 characters in production.")
        if settings.lab_orchestrator != "kubernetes":
            raise RuntimeError("Production requires LAB_ORCHESTRATOR=kubernetes.")
        if not settings.ai_service_token:
            raise RuntimeError("AI_SERVICE_TOKEN must be configured in production.")
        if not settings.redis_url:
            raise RuntimeError("REDIS_URL must be configured in production for shared rate limiting.")
        if not settings.lab_tls_cluster_issuer:
            raise RuntimeError("LAB_TLS_CLUSTER_ISSUER must be configured in production.")
        if not settings.email_verification_required or not all((settings.smtp_host, settings.smtp_from_email)):
            raise RuntimeError("Production requires email verification and SMTP_HOST/SMTP_FROM_EMAIL.")
        if not settings.cors_origins or any("localhost" in origin or "127.0.0.1" in origin
                                            for origin in settings.cors_origins):
            raise RuntimeError("Production CORS_ORIGINS must contain only deployed frontend origins.")
        if settings.lab_domain.endswith(".local"):
            raise RuntimeError("Production LAB_DOMAIN must be a public DNS name with TLS.")
    return settings

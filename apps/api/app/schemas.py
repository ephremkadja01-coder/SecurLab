from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator


class RegisterIn(BaseModel):
    email: EmailStr
    username: str = Field(min_length=3, max_length=32, pattern=r"^[a-zA-Z0-9_-]+$")
    password: str = Field(min_length=12, max_length=128)


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class VerifyEmailIn(BaseModel):
    token: str = Field(min_length=32, max_length=128)


class ResendVerificationIn(BaseModel):
    email: EmailStr


class RegisterOut(BaseModel):
    id: UUID
    username: str
    email_verification_required: bool
    message: str


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    email: EmailStr
    username: str
    plan: str
    country: str | None
    bio: str
    is_admin: bool
    created_at: datetime


class LabOut(BaseModel):
    id: str
    title: str
    description: str
    category: str
    difficulty: str
    points: int
    estimated_minutes: int
    objectives: list[str]
    prerequisites: list[str]


class LabAdminIn(BaseModel):
    id: str = Field(min_length=1, max_length=80, pattern=r"^[a-zA-Z0-9_-]+$")
    title: str = Field(min_length=1, max_length=160)
    description: str = Field(min_length=1, max_length=5000)
    category: str = Field(min_length=1, max_length=80)
    difficulty: str = Field(pattern="^(très facile|facile|moyen|difficile)$")
    points: int = Field(ge=1, le=10000)
    estimated_minutes: int = Field(default=30, ge=5, le=240)
    image: str = Field(default="", max_length=255)
    objectives: list[str] = Field(min_length=1, max_length=8)
    prerequisites: list[str] = Field(default_factory=list, max_length=20)
    published: bool = False

    @model_validator(mode="after")
    def validate_publication(self):
        if self.published and not self.image.strip():
            raise ValueError("Une image de conteneur est obligatoire pour publier un lab.")
        if self.id in self.prerequisites or len(set(self.prerequisites)) != len(self.prerequisites):
            raise ValueError("Les prérequis doivent être uniques et ne peuvent pas inclure le lab lui-même.")
        return self


class PlanUpdateIn(BaseModel):
    plan: str = Field(pattern="^(free|premium)$")


class ProfileUpdateIn(BaseModel):
    country: str | None = Field(default=None, min_length=2, max_length=2, pattern="^[A-Z]{2}$")
    bio: str = Field(default="", max_length=280)


class SolveOut(BaseModel):
    lab_id: str
    title: str
    category: str
    points_awarded: int
    hints_used: int
    duration_minutes: int
    solved_at: datetime


class InstanceOut(BaseModel):
    id: UUID
    lab_id: str
    status: str
    access_url: str | None
    expires_at: datetime


class FlagSubmitIn(BaseModel):
    instance_id: UUID
    flag: str = Field(min_length=10, max_length=200, pattern=r"^SECURLAB\{[A-Za-z0-9_-]{4,180}\}$")


class FlagSubmitOut(BaseModel):
    correct: bool
    points_awarded: int
    total_points: int
    message: str


class HintIn(BaseModel):
    instance_id: UUID
    level: int = Field(ge=1, le=3)
    message: str = Field(min_length=1, max_length=2000)
    language: str = Field(default="fr", pattern="^(fr|en)$")


class RecommendationOut(BaseModel):
    recommendations: list[dict]
    strategy: str


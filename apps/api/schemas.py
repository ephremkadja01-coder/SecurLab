"""Pydantic v2 request and response schemas."""

from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class UserCreate(BaseModel):
    email: EmailStr
    username: str = Field(min_length=3, max_length=50, pattern=r"^[A-Za-z0-9_.-]+$")
    workspace_name: str | None = Field(default=None, min_length=2, max_length=120)
    sector: str = Field(default="Général", min_length=2, max_length=80)
    # bcrypt accepts at most 72 UTF-8 bytes; this cap prevents backend errors.
    password: str = Field(min_length=8, max_length=72)

    @field_validator("password")
    @classmethod
    def password_byte_limit(cls, value: str) -> str:
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Le mot de passe ne peut pas dépasser 72 octets.")
        return value


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=72)

    @field_validator("password")
    @classmethod
    def password_byte_limit(cls, value: str) -> str:
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Le mot de passe ne peut pas dépasser 72 octets.")
        return value


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    workspace_id: int
    email: EmailStr
    username: str
    is_active: bool
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class WorkspaceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    sector: str
    created_at: datetime


class WorkspaceUpdate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    sector: str = Field(min_length=2, max_length=80)


class ProductCreate(BaseModel):
    sku: str | None = Field(default=None, max_length=80)
    name: str = Field(min_length=1, max_length=160)
    category: str = Field(default="Général", min_length=1, max_length=100)
    unit: str = Field(default="unité", min_length=1, max_length=30)
    min_stock: Decimal = Field(default=Decimal("0"), ge=0, max_digits=12, decimal_places=3)
    initial_quantity: Decimal = Field(default=Decimal("0"), ge=0, max_digits=12, decimal_places=3)

    @field_validator("sku")
    @classmethod
    def normalize_sku(cls, value: str | None) -> str | None:
        normalized = value.strip().upper() if value else None
        return normalized or None


class ProductUpdate(BaseModel):
    sku: str | None = Field(default=None, max_length=80)
    name: str = Field(min_length=1, max_length=160)
    category: str = Field(min_length=1, max_length=100)
    unit: str = Field(min_length=1, max_length=30)
    min_stock: Decimal = Field(ge=0, max_digits=12, decimal_places=3)

    @field_validator("sku")
    @classmethod
    def normalize_sku(cls, value: str | None) -> str | None:
        normalized = value.strip().upper() if value else None
        return normalized or None


class ProductResponse(BaseModel):
    id: int
    sku: str | None
    name: str
    category: str
    unit: str
    min_stock: Decimal
    stock_quantity: Decimal
    is_low_stock: bool
    is_active: bool
    created_at: datetime


class MovementCreate(BaseModel):
    movement_type: Literal["receipt", "issue", "count"]
    quantity: Decimal = Field(ge=0, max_digits=12, decimal_places=3)
    reference: str | None = Field(default=None, max_length=120)
    note: str | None = Field(default=None, max_length=2000)
    idempotency_key: str | None = Field(default=None, min_length=16, max_length=64, pattern=r"^[A-Za-z0-9_-]+$")

    @field_validator("quantity")
    @classmethod
    def movement_quantity_must_be_positive(cls, value: Decimal, info) -> Decimal:
        if info.data.get("movement_type") in {"receipt", "issue"} and value <= 0:
            raise ValueError("La quantité doit être supérieure à zéro pour une entrée ou une sortie.")
        return value


class MovementResponse(BaseModel):
    id: int
    product_id: int
    product_name: str
    product_sku: str | None
    movement_type: str
    quantity: Decimal
    counted_quantity: Decimal | None
    unit: str
    reference: str | None
    note: str | None
    user_name: str
    created_at: datetime


class DashboardResponse(BaseModel):
    product_count: int
    low_stock_count: int
    out_of_stock_count: int
    movement_count_30d: int
    low_stock_products: list[ProductResponse]
    recent_movements: list[MovementResponse]

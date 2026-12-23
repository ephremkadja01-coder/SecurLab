"""SecurLab inventory API with workspace isolation and an auditable stock ledger."""

import os
from datetime import datetime, timedelta, timezone
from decimal import Decimal

import httpx
from fastapi import Depends, FastAPI, HTTPException, Response, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import AliasChoices, BaseModel, ConfigDict, Field
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from auth import create_access_token, get_current_user, hash_password, verify_password
from database import get_db
from models import Product, StockMovement, User, Workspace
from schemas import (
    DashboardResponse,
    MovementCreate,
    MovementResponse,
    ProductCreate,
    ProductResponse,
    ProductUpdate,
    TokenResponse,
    UserCreate,
    UserLogin,
    UserResponse,
    WorkspaceResponse,
    WorkspaceUpdate,
)


app = FastAPI(
    title="SecurStock API",
    description="Gestion de stocks multi-organisation : articles, mouvements et alertes de seuil.",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",") if origin.strip()],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Idempotency-Key"],
    max_age=600,
)


def _workspace(db: Session, user: User) -> Workspace:
    workspace = db.get(Workspace, user.workspace_id)
    if workspace is None:
        raise HTTPException(status_code=403, detail="Aucun espace de stock n'est associé à ce compte.")
    return workspace


def _product(db: Session, user: User, product_id: int, *, lock: bool = False) -> Product:
    statement = select(Product).where(
        Product.id == product_id,
        Product.workspace_id == user.workspace_id,
        Product.is_active.is_(True),
    )
    if lock:
        statement = statement.with_for_update()
    product = db.scalar(statement)
    if product is None:
        raise HTTPException(status_code=404, detail="Article introuvable.")
    return product


def _balance(db: Session, product: Product) -> Decimal:
    value = db.scalar(
        select(func.coalesce(func.sum(StockMovement.quantity), 0)).where(
            StockMovement.workspace_id == product.workspace_id,
            StockMovement.product_id == product.id,
        )
    )
    return Decimal(value or 0)


def _product_rows(db: Session, user: User) -> list[ProductResponse]:
    rows = db.execute(
        select(Product, func.coalesce(func.sum(StockMovement.quantity), 0).label("stock_quantity"))
        .outerjoin(
            StockMovement,
            (StockMovement.product_id == Product.id)
            & (StockMovement.workspace_id == Product.workspace_id),
        )
        .where(Product.workspace_id == user.workspace_id, Product.is_active.is_(True))
        .group_by(Product.id)
        .order_by(Product.name.asc())
    ).all()
    result = []
    for product, quantity in rows:
        stock = Decimal(quantity or 0)
        result.append(
            ProductResponse(
                id=product.id,
                sku=product.sku,
                name=product.name,
                category=product.category,
                unit=product.unit,
                min_stock=product.min_stock,
                stock_quantity=stock,
                is_low_stock=stock <= product.min_stock,
                is_active=product.is_active,
                created_at=product.created_at,
            )
        )
    return result


def _movement_rows(db: Session, user: User, limit: int = 8) -> list[MovementResponse]:
    rows = db.execute(
        select(StockMovement, Product, User.username)
        .join(Product, (Product.id == StockMovement.product_id) & (Product.workspace_id == StockMovement.workspace_id))
        .join(User, User.id == StockMovement.user_id)
        .where(StockMovement.workspace_id == user.workspace_id)
        .order_by(StockMovement.created_at.desc(), StockMovement.id.desc())
        .limit(limit)
    ).all()
    return [
        MovementResponse(
            id=movement.id,
            product_id=product.id,
            product_name=product.name,
            product_sku=product.sku,
            movement_type=movement.movement_type,
            quantity=movement.quantity,
            counted_quantity=movement.counted_quantity,
            unit=product.unit,
            reference=movement.reference,
            note=movement.note,
            user_name=username,
            created_at=movement.created_at,
        )
        for movement, product, username in rows
    ]


@app.get("/")
def read_root() -> dict[str, str]:
    return {"message": "SecurLab Stock API"}


@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "stock-api", "version": "2.0.0"}


@app.get("/readyz")
def readiness_check(db: Session = Depends(get_db)) -> dict[str, str]:
    db.execute(select(1))
    return {"status": "ready"}


@app.post("/api/v1/auth/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(request: UserCreate, db: Session = Depends(get_db)) -> User:
    email = str(request.email).lower()
    existing = db.scalar(select(User).where((User.email == email) | (User.username == request.username)))
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email ou nom d'utilisateur déjà utilisé")

    workspace = Workspace(
        name=(request.workspace_name or f"Stock de {request.username}").strip(),
        sector=request.sector.strip(),
    )
    db.add(workspace)
    db.flush()
    user = User(
        workspace_id=workspace.id,
        email=email,
        username=request.username,
        hashed_password=hash_password(request.password),
    )
    db.add(user)
    try:
        db.commit()
        db.refresh(user)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email ou nom d'utilisateur déjà utilisé") from exc
    return user


@app.post("/api/v1/auth/login", response_model=TokenResponse)
def login(request: UserLogin, db: Session = Depends(get_db)) -> TokenResponse:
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
def read_current_user(current_user: User = Depends(get_current_user)) -> User:
    return current_user


@app.get("/api/v1/workspace", response_model=WorkspaceResponse)
def read_workspace(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Workspace:
    return _workspace(db, current_user)


@app.patch("/api/v1/workspace", response_model=WorkspaceResponse)
def update_workspace(
    request: WorkspaceUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Workspace:
    workspace = _workspace(db, current_user)
    workspace.name = request.name.strip()
    workspace.sector = request.sector.strip()
    db.commit()
    db.refresh(workspace)
    return workspace


@app.get("/api/v1/dashboard", response_model=DashboardResponse)
def read_dashboard(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> DashboardResponse:
    products = _product_rows(db, current_user)
    cutoff = datetime.now(timezone.utc) - timedelta(days=30)
    movement_count = db.scalar(
        select(func.count(StockMovement.id)).where(
            StockMovement.workspace_id == current_user.workspace_id,
            StockMovement.created_at >= cutoff,
        )
    ) or 0
    low_stock = [item for item in products if item.is_low_stock]
    return DashboardResponse(
        product_count=len(products),
        low_stock_count=len(low_stock),
        out_of_stock_count=sum(item.stock_quantity <= 0 for item in products),
        movement_count_30d=movement_count,
        low_stock_products=low_stock[:8],
        recent_movements=_movement_rows(db, current_user, limit=8),
    )


@app.get("/api/v1/products", response_model=list[ProductResponse])
def list_products(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[ProductResponse]:
    return _product_rows(db, current_user)


@app.post("/api/v1/products", response_model=ProductResponse, status_code=status.HTTP_201_CREATED)
def create_product(
    request: ProductCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProductResponse:
    product = Product(
        workspace_id=current_user.workspace_id,
        sku=request.sku,
        name=request.name.strip(),
        category=request.category.strip(),
        unit=request.unit.strip(),
        min_stock=request.min_stock,
    )
    db.add(product)
    try:
        db.flush()
        if request.initial_quantity > 0:
            db.add(
                StockMovement(
                    workspace_id=current_user.workspace_id,
                    product_id=product.id,
                    user_id=current_user.id,
                    movement_type="receipt",
                    quantity=request.initial_quantity,
                    note="Stock initial à la création de l’article",
                )
            )
        db.commit()
        db.refresh(product)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="Cette référence SKU existe déjà dans votre espace.") from exc
    quantity = _balance(db, product)
    return ProductResponse(
        id=product.id,
        sku=product.sku,
        name=product.name,
        category=product.category,
        unit=product.unit,
        min_stock=product.min_stock,
        stock_quantity=quantity,
        is_low_stock=quantity <= product.min_stock,
        is_active=product.is_active,
        created_at=product.created_at,
    )


@app.patch("/api/v1/products/{product_id}", response_model=ProductResponse)
def update_product(
    product_id: int,
    request: ProductUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProductResponse:
    product = _product(db, current_user, product_id, lock=True)
    for field, value in request.model_dump().items():
        setattr(product, field, value.strip() if isinstance(value, str) else value)
    try:
        db.commit()
        db.refresh(product)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="Cette référence SKU existe déjà dans votre espace.") from exc
    quantity = _balance(db, product)
    return ProductResponse(
        id=product.id, sku=product.sku, name=product.name, category=product.category, unit=product.unit,
        min_stock=product.min_stock, stock_quantity=quantity, is_low_stock=quantity <= product.min_stock,
        is_active=product.is_active, created_at=product.created_at,
    )


@app.delete("/api/v1/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def archive_product(
    product_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    product = _product(db, current_user, product_id, lock=True)
    if _balance(db, product) != 0:
        raise HTTPException(status_code=409, detail="Un article en stock ne peut pas être archivé. Enregistre d'abord une sortie ou un inventaire.")
    product.is_active = False
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@app.post("/api/v1/products/{product_id}/movements", response_model=MovementResponse, status_code=status.HTTP_201_CREATED)
def create_movement(
    product_id: int,
    request: MovementCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MovementResponse:
    product = _product(db, current_user, product_id, lock=True)
    if request.idempotency_key:
        existing = db.scalar(
            select(StockMovement).where(
                StockMovement.workspace_id == current_user.workspace_id,
                StockMovement.idempotency_key == request.idempotency_key,
            )
        )
        if existing:
            if existing.product_id != product.id:
                raise HTTPException(status_code=409, detail="Cette clé d'opération a déjà été utilisée.")
            return MovementResponse(
                id=existing.id, product_id=product.id, product_name=product.name, product_sku=product.sku,
                movement_type=existing.movement_type, quantity=existing.quantity,
                counted_quantity=existing.counted_quantity, unit=product.unit, reference=existing.reference,
                note=existing.note, user_name=current_user.username, created_at=existing.created_at,
            )

    current_quantity = _balance(db, product)
    counted_quantity: Decimal | None = None
    if request.movement_type == "receipt":
        signed_quantity = request.quantity
        movement_type = "receipt"
    elif request.movement_type == "issue":
        signed_quantity = -request.quantity
        movement_type = "issue"
    else:
        counted_quantity = request.quantity
        signed_quantity = request.quantity - current_quantity
        movement_type = "adjustment"
    if current_quantity + signed_quantity < 0:
        raise HTTPException(status_code=409, detail=f"Stock insuffisant : {current_quantity} {product.unit} disponible(s).")

    movement = StockMovement(
        workspace_id=current_user.workspace_id,
        product_id=product.id,
        user_id=current_user.id,
        movement_type=movement_type,
        quantity=signed_quantity,
        counted_quantity=counted_quantity,
        reference=request.reference.strip() if request.reference else None,
        note=request.note.strip() if request.note else None,
        idempotency_key=request.idempotency_key,
    )
    db.add(movement)
    try:
        db.commit()
        db.refresh(movement)
    except IntegrityError as exc:
        db.rollback()
        if request.idempotency_key:
            existing = db.scalar(
                select(StockMovement).where(
                    StockMovement.workspace_id == current_user.workspace_id,
                    StockMovement.idempotency_key == request.idempotency_key,
                )
            )
            if existing and existing.product_id == product.id:
                return MovementResponse(
                    id=existing.id, product_id=product.id, product_name=product.name, product_sku=product.sku,
                    movement_type=existing.movement_type, quantity=existing.quantity,
                    counted_quantity=existing.counted_quantity, unit=product.unit, reference=existing.reference,
                    note=existing.note, user_name=current_user.username, created_at=existing.created_at,
                )
        raise HTTPException(status_code=409, detail="L'opération n'a pas pu être enregistrée.") from exc
    return MovementResponse(
        id=movement.id, product_id=product.id, product_name=product.name, product_sku=product.sku,
        movement_type=movement.movement_type, quantity=movement.quantity,
        counted_quantity=movement.counted_quantity, unit=product.unit, reference=movement.reference,
        note=movement.note, user_name=current_user.username, created_at=movement.created_at,
    )


@app.get("/api/v1/movements", response_model=list[MovementResponse])
def list_movements(
    limit: int = 100,
    product_id: int | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[MovementResponse]:
    limit = min(max(limit, 1), 500)
    statement = (
        select(StockMovement, Product, User.username)
        .join(Product, (Product.id == StockMovement.product_id) & (Product.workspace_id == StockMovement.workspace_id))
        .join(User, User.id == StockMovement.user_id)
        .where(StockMovement.workspace_id == current_user.workspace_id)
    )
    if product_id is not None:
        statement = statement.where(StockMovement.product_id == product_id)
    rows = db.execute(statement.order_by(StockMovement.created_at.desc(), StockMovement.id.desc()).limit(limit)).all()
    return [
        MovementResponse(
            id=movement.id, product_id=product.id, product_name=product.name, product_sku=product.sku,
            movement_type=movement.movement_type, quantity=movement.quantity,
            counted_quantity=movement.counted_quantity, unit=product.unit, reference=movement.reference,
            note=movement.note, user_name=username, created_at=movement.created_at,
        )
        for movement, product, username in rows
    ]


class HintProxyRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    context_id: str = Field(
        default="inventory",
        min_length=1,
        max_length=100,
        pattern=r"^[A-Za-z0-9_-]+$",
        validation_alias=AliasChoices("context_id", "lab_id"),
    )
    user_message: str = Field(min_length=1, max_length=2000)
    hint_level: int = Field(default=1, ge=1, le=3)


@app.post("/api/v1/ai/hint")
async def proxy_ai_hint(request: HintProxyRequest, current_user: User = Depends(get_current_user)) -> dict:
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
        raise HTTPException(status_code=exc.response.status_code, detail="L'assistant n'a pas pu traiter la demande") from exc
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail="Le service IA est indisponible") from exc

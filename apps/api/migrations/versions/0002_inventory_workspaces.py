"""Create tenant scoped inventory workspaces and stock ledger.

Revision ID: 0002_inventory_workspaces
Revises: 0001_initial_schema
"""
from alembic import op
import sqlalchemy as sa

revision = "0002_inventory_workspaces"
down_revision = "0001_initial_schema"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "workspaces",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("sector", sa.String(length=80), server_default="Général", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
    )
    op.add_column("users", sa.Column("workspace_id", sa.Integer(), nullable=True))

    bind = op.get_bind()
    users = sa.table("users", sa.column("id", sa.Integer()), sa.column("username", sa.String()))
    workspaces = sa.table("workspaces", sa.column("id", sa.Integer()), sa.column("name", sa.String()), sa.column("sector", sa.String()))
    for user_id, username in bind.execute(sa.select(users.c.id, users.c.username)).all():
        result = bind.execute(sa.insert(workspaces).values(name=f"Inventaire {username}", sector="Général"))
        bind.execute(sa.update(users).where(users.c.id == user_id).values(workspace_id=result.inserted_primary_key[0]))

    with op.batch_alter_table("users") as batch_op:
        batch_op.alter_column("workspace_id", existing_type=sa.Integer(), nullable=False)
        batch_op.create_foreign_key("fk_users_workspace_id_workspaces", "workspaces", ["workspace_id"], ["id"], ondelete="RESTRICT")
        batch_op.drop_column("score")
    op.create_index("ix_users_workspace_id", "users", ["workspace_id"])

    op.create_table(
        "products",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("workspace_id", sa.Integer(), nullable=False),
        sa.Column("sku", sa.String(length=80), nullable=True),
        sa.Column("name", sa.String(length=160), nullable=False),
        sa.Column("category", sa.String(length=100), server_default="Général", nullable=False),
        sa.Column("unit", sa.String(length=30), server_default="unité", nullable=False),
        sa.Column("min_stock", sa.Numeric(12, 3), server_default="0", nullable=False),
        sa.Column("is_active", sa.Boolean(), server_default=sa.true(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["workspace_id"], ["workspaces.id"], ondelete="RESTRICT"),
        sa.CheckConstraint("min_stock >= 0", name="ck_products_min_stock_nonnegative"),
        sa.UniqueConstraint("workspace_id", "sku", name="uq_products_workspace_sku"),
    )
    op.create_index("ix_products_workspace_id", "products", ["workspace_id"])
    op.create_index("ix_products_name", "products", ["name"])

    op.create_table(
        "stock_movements",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("workspace_id", sa.Integer(), nullable=False),
        sa.Column("product_id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("movement_type", sa.String(length=20), nullable=False),
        sa.Column("quantity", sa.Numeric(12, 3), nullable=False),
        sa.Column("counted_quantity", sa.Numeric(12, 3), nullable=True),
        sa.Column("reference", sa.String(length=120), nullable=True),
        sa.Column("note", sa.Text(), nullable=True),
        sa.Column("idempotency_key", sa.String(length=64), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["workspace_id"], ["workspaces.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["product_id"], ["products.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="RESTRICT"),
        sa.CheckConstraint("movement_type IN ('receipt', 'issue', 'adjustment')", name="ck_stock_movements_type"),
        sa.UniqueConstraint("workspace_id", "idempotency_key", name="uq_stock_movements_idempotency"),
    )
    for column in ("workspace_id", "product_id", "user_id", "created_at"):
        op.create_index(f"ix_stock_movements_{column}", "stock_movements", [column])


def downgrade() -> None:
    for column in ("workspace_id", "product_id", "user_id", "created_at"):
        op.drop_index(f"ix_stock_movements_{column}", table_name="stock_movements")
    op.drop_table("stock_movements")
    op.drop_index("ix_products_name", table_name="products")
    op.drop_index("ix_products_workspace_id", table_name="products")
    op.drop_table("products")
    op.drop_index("ix_users_workspace_id", table_name="users")
    with op.batch_alter_table("users") as batch_op:
        batch_op.add_column(sa.Column("score", sa.Integer(), server_default="0", nullable=False))
        batch_op.drop_constraint("fk_users_workspace_id_workspaces", type_="foreignkey")
        batch_op.drop_column("workspace_id")
    op.drop_table("workspaces")

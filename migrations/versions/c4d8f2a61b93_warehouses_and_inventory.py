"""warehouses and per-warehouse inventory

Moves stock from products.quantity into inventory (product x warehouse) and ties every
stock movement to a warehouse. Existing stock lands in a default "Main Warehouse".

Revision ID: c4d8f2a61b93
Revises: b7c1e9a4d2f0
Create Date: 2026-12-01 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = 'c4d8f2a61b93'
down_revision: Union[str, Sequence[str], None] = 'b7c1e9a4d2f0'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

NEW_PERMISSIONS = {
    'admin': ['warehouse.read', 'warehouse.create'],
    'user': ['warehouse.read'],
}


def upgrade() -> None:
    op.create_table(
        'warehouses',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=100), nullable=False),
        sa.Column('location', sa.String(length=255), server_default='', nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('name'),
    )
    op.create_table(
        'inventory',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('product_id', sa.Integer(), nullable=False),
        sa.Column('warehouse_id', sa.Integer(), nullable=False),
        sa.Column('quantity', sa.Integer(), server_default=sa.text('0'), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['product_id'], ['products.id']),
        sa.ForeignKeyConstraint(['warehouse_id'], ['warehouses.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('product_id', 'warehouse_id', name='uq_inventory_product_warehouse'),
    )
    op.create_index(op.f('ix_inventory_product_id'), 'inventory', ['product_id'], unique=False)
    op.create_index(op.f('ix_inventory_warehouse_id'), 'inventory', ['warehouse_id'], unique=False)

    # Default warehouse so existing stock/movements have somewhere to live.
    op.execute("INSERT INTO warehouses (name, location) VALUES ('Main Warehouse', '')")

    op.add_column('stock_movements', sa.Column('warehouse_id', sa.Integer(), nullable=True))
    op.execute("UPDATE stock_movements SET warehouse_id = (SELECT id FROM warehouses WHERE name = 'Main Warehouse')")
    op.alter_column('stock_movements', 'warehouse_id', existing_type=sa.Integer(), nullable=False)
    op.create_foreign_key('fk_stock_movements_warehouse', 'stock_movements', 'warehouses', ['warehouse_id'], ['id'])
    op.create_index(op.f('ix_stock_movements_warehouse_id'), 'stock_movements', ['warehouse_id'], unique=False)

    op.execute(
        "INSERT INTO inventory (product_id, warehouse_id, quantity) "
        "SELECT p.id, w.id, p.quantity FROM products p "
        "JOIN warehouses w ON w.name = 'Main Warehouse' WHERE p.quantity > 0"
    )
    op.drop_column('products', 'quantity')

    # New permissions for the seeded system roles (IGNORE: a fresh DB may already have them from the seed migration).
    for role, perms in NEW_PERMISSIONS.items():
        for perm in perms:
            op.execute(
                f"INSERT IGNORE INTO role_permissions (role_id, permission) "
                f"SELECT id, '{perm}' FROM roles WHERE name = '{role}' AND is_system = TRUE"
            )


def downgrade() -> None:
    op.execute(
        "DELETE FROM role_permissions WHERE permission IN ('warehouse.read', 'warehouse.create')"
    )
    op.add_column('products', sa.Column('quantity', sa.Integer(), server_default=sa.text('0'), nullable=False))
    op.execute(
        "UPDATE products p SET quantity = "
        "(SELECT COALESCE(SUM(i.quantity), 0) FROM inventory i WHERE i.product_id = p.id)"
    )
    op.drop_index(op.f('ix_stock_movements_warehouse_id'), table_name='stock_movements')
    op.drop_constraint('fk_stock_movements_warehouse', 'stock_movements', type_='foreignkey')
    op.drop_column('stock_movements', 'warehouse_id')
    op.drop_table('inventory')
    op.drop_table('warehouses')

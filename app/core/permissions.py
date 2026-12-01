from enum import StrEnum

class Permission(StrEnum):
   INVENTORY_CREATE = "inventory.create"
   INVENTORY_READ = "inventory_read"
   PRODUCT_CREATE = "product.create"
   PRODUCT_READ = "product.read"
   USER_READ = "user.read"
   USER_CREATE = "user.create"
   WAREHOUSE_READ = "warehouse.read"
   WAREHOUSE_CREATE = "warehouse.create"

SYSTEM_ROLE_PERMISSIONS : dict[str,frozenset[Permission]] = {
   "admin": frozenset(Permission),
   "user" : frozenset({Permission.INVENTORY_CREATE,Permission.INVENTORY_READ,Permission.WAREHOUSE_READ})
}

def get_permissions_by_name() -> list[str] :
   return [permission.value for permission in Permission]

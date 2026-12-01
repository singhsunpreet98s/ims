// Must mirror app/core/permissions.py (note: backend uses "inventory_read" with an underscore).
export const PERMISSIONS = {
  INVENTORY_CREATE: "inventory.create",
  INVENTORY_READ: "inventory_read",
  PRODUCT_CREATE: "product.create",
  PRODUCT_READ: "product.read",
  USER_READ: "user.read",
  USER_CREATE: "user.create",
  WAREHOUSE_READ: "warehouse.read",
  WAREHOUSE_CREATE: "warehouse.create",
} as const

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]

export const PERMISSION_META: Record<Permission, { label: string; group: string }> = {
  "product.read": { label: "View products", group: "Products" },
  "product.create": { label: "Create products", group: "Products" },
  "inventory_read": { label: "View inventory", group: "Inventory" },
  "inventory.create": { label: "Add / remove stock", group: "Inventory" },
  "user.read": { label: "View users", group: "Users" },
  "user.create": { label: "Create users & roles", group: "Users" },
  "warehouse.read": { label: "View warehouses", group: "Warehouses" },
  "warehouse.create": { label: "Create warehouses", group: "Warehouses" },
}

export const ALL_PERMISSIONS = Object.values(PERMISSIONS) as Permission[]

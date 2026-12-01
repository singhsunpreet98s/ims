import type { Permission } from "@/lib/permissions"

export interface Role {
  id: number
  name: string
  description: string
  is_system: boolean
  permissions: Permission[]
}

export interface User {
  id: number
  email: string
  first_name: string
  last_name: string
  role_id: number
}

export interface Warehouse {
  id: number
  name: string
  location: string
  /** Distinct products with stock on hand here */
  sku_count: number
  total_units: number
  created_at: string
}

export interface Product {
  id: number
  sku: string
  name: string
  category: string
  unit_price: number
  reorder_level: number
  /** Sum of on-hand stock across all warehouses */
  total_quantity: number
  created_at: string
}

/** Stock of one product in one warehouse. */
export interface InventoryItem {
  product_id: number
  product_name: string
  sku: string
  reorder_level: number
  warehouse_id: number
  warehouse_name: string
  quantity: number
}

export interface StockMovement {
  id: number
  product_id: number
  product_name: string
  warehouse_id: number
  warehouse_name: string
  type: "in" | "out"
  quantity: number
  note: string
  user_name: string
  created_at: string
}

export interface NewMovement {
  product_id: number
  warehouse_id: number
  type: "in" | "out"
  quantity: number
  note: string
}

export interface LoginResult {
  token: string
  user: User
}

export interface NewWarehouse {
  name: string
  location: string
}

export interface NewProduct {
  sku: string
  name: string
  category: string
  unit_price: number
  reorder_level: number
}

export interface NewUser {
  email: string
  password: string
  first_name: string
  last_name: string
  role_id: number
}

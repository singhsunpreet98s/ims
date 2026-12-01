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

export interface Product {
  id: number
  sku: string
  name: string
  category: string
  unit_price: number
  quantity: number
  reorder_level: number
  created_at: string
}

export interface StockMovement {
  id: number
  product_id: number
  product_name: string
  type: "in" | "out"
  quantity: number
  note: string
  user_name: string
  created_at: string
}

export interface LoginResult {
  token: string
  user: User
}

export interface NewProduct {
  sku: string
  name: string
  category: string
  unit_price: number
  quantity: number
  reorder_level: number
}

export interface NewUser {
  email: string
  password: string
  first_name: string
  last_name: string
  role_id: number
}

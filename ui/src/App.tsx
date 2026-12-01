import { Navigate, Route, Routes } from "react-router-dom"
import AppLayout from "@/components/layout/AppLayout"
import { RequirePermission } from "@/components/shared"
import { PERMISSIONS } from "@/lib/permissions"
import Dashboard from "@/pages/Dashboard"
import Inventory from "@/pages/Inventory"
import Login from "@/pages/Login"
import Products from "@/pages/Products"
import RoleEdit from "@/pages/RoleEdit"
import Roles from "@/pages/Roles"
import Users from "@/pages/Users"
import Warehouses from "@/pages/Warehouses"

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<AppLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="products" element={<RequirePermission perm={PERMISSIONS.PRODUCT_READ}><Products /></RequirePermission>} />
        <Route path="inventory" element={<RequirePermission perm={PERMISSIONS.INVENTORY_READ}><Inventory /></RequirePermission>} />
        <Route path="warehouses" element={<RequirePermission perm={PERMISSIONS.WAREHOUSE_READ}><Warehouses /></RequirePermission>} />
        <Route path="users"element={<RequirePermission perm={PERMISSIONS.USER_READ}><Users /></RequirePermission>} />
        <Route path="roles" element={<RequirePermission perm={PERMISSIONS.USER_READ}><Roles /></RequirePermission>} />
        <Route path="roles/:id" element={<RequirePermission perm={PERMISSIONS.USER_READ}><RoleEdit /></RequirePermission>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

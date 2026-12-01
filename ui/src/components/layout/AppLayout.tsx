import { Link, NavLink, Navigate, Outlet, useLocation } from "react-router-dom"
import { useTheme } from "next-themes"
import { Boxes, Building2, LayoutDashboard, LogOut, Moon, Package, ShieldCheck, Sun, Users, Warehouse } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/hooks/useAuth"
import { PERMISSIONS, type Permission } from "@/lib/permissions"

const NAV: { to: string; label: string; icon: typeof Package; perm?: Permission }[] = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/products", label: "Products", icon: Package, perm: PERMISSIONS.PRODUCT_READ },
  { to: "/warehouses", label: "Warehouses", icon: Building2, perm: PERMISSIONS.WAREHOUSE_READ },
  { to: "/inventory", label: "Inventory", icon: Warehouse, perm: PERMISSIONS.INVENTORY_READ },
  { to: "/users", label: "Users", icon: Users, perm: PERMISSIONS.USER_READ },
  { to: "/roles", label: "Roles & Permissions", icon: ShieldCheck, perm: PERMISSIONS.USER_READ },
]

export default function AppLayout() {
  const { user, role, loading, can, logout } = useAuth()
  const { resolvedTheme, setTheme } = useTheme()
  const location = useLocation()

  if (loading) return <Skeleton className="m-6 h-[80vh]" />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />

  const initials = `${user.first_name[0] ?? ""}${user.last_name[0] ?? ""}`.toUpperCase()

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <Link to="/" className="flex items-center gap-2 px-2 py-1.5 font-semibold">
            <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Boxes className="size-4" />
            </span>
            IMS
          </Link>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Menu</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {NAV.filter((n) => !n.perm || can(n.perm)).map((n) => (
                  <SidebarMenuItem key={n.to}>
                    <NavLink to={n.to} end={n.to === "/"}>
                      {({ isActive }) => (
                        <SidebarMenuButton isActive={isActive} render={<span />}>
                          <n.icon />
                          <span>{n.label}</span>
                        </SidebarMenuButton>
                      )}
                    </NavLink>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <div className="px-2 py-1 text-xs text-muted-foreground">
            Signed in as <span className="font-medium capitalize text-foreground">{role?.name ?? "unknown"}</span>
          </div>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset>
        <header className="flex h-14 items-center gap-2 border-b px-4">
          <SidebarTrigger />
          <div className="ml-auto flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Toggle theme"
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            >
              {resolvedTheme === "dark" ? <Sun /> : <Moon />}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label="Account" />}>
                <Avatar className="size-7">
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="flex flex-col">
                  <span>
                    {user.first_name} {user.last_name}
                  </span>
                  <span className="text-xs font-normal text-muted-foreground">{user.email}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout}>
                  <LogOut /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  )
}

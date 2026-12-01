import type { ReactNode } from "react"
import { ShieldAlert } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/hooks/useAuth"
import type { Permission } from "@/lib/permissions"

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  )
}

/** Route guard: shows a 403 panel when the current role lacks the permission. */
export function RequirePermission({ perm, children }: { perm: Permission; children: ReactNode }) {
  const { can } = useAuth()
  if (!can(perm)) {
    return (
      <div className="flex flex-col items-center gap-2 py-24 text-center">
        <ShieldAlert className="size-10 text-muted-foreground" />
        <h2 className="text-lg font-semibold">Access denied</h2>
        <p className="text-sm text-muted-foreground">Your role does not include the permission to view this page.</p>
      </div>
    )
  }
  return <>{children}</>
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-10 w-full" />
      ))}
    </div>
  )
}

export const money = (n: number) => new Intl.NumberFormat(undefined, { style: "currency", currency: "USD" }).format(n)
export const when = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })

/** Extracts a readable message from RTK Query errors ({error:{message}} | {detail}) or plain Errors. */
export function errMsg(e: unknown): string {
  if (e && typeof e === "object") {
    const err = e as { status?: unknown; data?: any; message?: string; error?: string }
    const m = err.data?.error?.message ?? (typeof err.data?.detail === "string" ? err.data.detail : undefined)
    if (m) return m
    if (err.status === "FETCH_ERROR") return "Cannot reach the server. Is the backend running on port 8000?"
    if (err.message) return err.message
    if (err.error) return err.error
  }
  return "Something went wrong"
}

export function stockStatus(p: { quantity: number; reorder_level: number }) {
  if (p.quantity === 0) return { label: "Out of stock", variant: "destructive" as const }
  if (p.quantity <= p.reorder_level) return { label: "Low stock", variant: "secondary" as const }
  return { label: "In stock", variant: "outline" as const }
}

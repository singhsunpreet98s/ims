import { useMemo } from "react"
import { AlertTriangle, ArrowDownToLine, ArrowUpFromLine, DollarSign, Package, Warehouse } from "lucide-react"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { useGetMovementsQuery, useGetProductsQuery } from "@/store/apiSlice"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { PageHeader, money, stockStatus, when } from "@/components/shared"
import { useAuth } from "@/hooks/useAuth"
import { PERMISSIONS } from "@/lib/permissions"

function Stat({ title, value, icon: Icon, loading }: { title: string; value: string; icon: typeof Package; loading: boolean }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardDescription>{title}</CardDescription>
        <Icon className="size-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>{loading ? <Skeleton className="h-8 w-24" /> : <div className="text-2xl font-semibold">{value}</div>}</CardContent>
    </Card>
  )
}

export default function Dashboard() {
  const { user, can } = useAuth()
  const canProducts = can(PERMISSIONS.PRODUCT_READ)
  const canMoves = can(PERMISSIONS.INVENTORY_READ)
  const products = useGetProductsQuery(undefined, { skip: !canProducts })
  const movements = useGetMovementsQuery(undefined, { skip: !canMoves })

  const stats = useMemo(() => {
    const list = products.data ?? []
    return {
      count: list.length,
      units: list.reduce((s, p) => s + p.total_quantity, 0),
      value: list.reduce((s, p) => s + p.total_quantity * p.unit_price, 0),
      low: list.filter((p) => p.total_quantity <= p.reorder_level).sort((a, b) => a.total_quantity - b.total_quantity),
    }
  }, [products.data])

  const series = useMemo(() => {
    const buckets = Array.from({ length: 7 }, (_, i) => {
      const d = new Date()
      d.setHours(0, 0, 0, 0)
      d.setDate(d.getDate() - (6 - i))
      return { key: d.toDateString(), label: d.toLocaleDateString(undefined, { weekday: "short" }), in: 0, out: 0 }
    })
    for (const m of movements.data ?? []) {
      const b = buckets.find((x) => x.key === new Date(m.created_at).toDateString())
      if (b) b[m.type] += m.quantity
    }
    return buckets
  }, [movements.data])

  return (
    <>
      <PageHeader title={`Welcome back, ${user?.first_name}`} description="Overview of your inventory." />

      {canProducts && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat title="Products" value={String(stats.count)} icon={Package} loading={products.isLoading} />
          <Stat title="Units in stock" value={stats.units.toLocaleString()} icon={Warehouse} loading={products.isLoading} />
          <Stat title="Stock value" value={money(stats.value)} icon={DollarSign} loading={products.isLoading} />
          <Stat title="Low / out of stock" value={String(stats.low.length)} icon={AlertTriangle} loading={products.isLoading} />
        </div>
      )}

      {!canProducts && !canMoves && (
        <p className="text-sm text-muted-foreground">Your role has no inventory permissions yet. Ask an admin to update it.</p>
      )}

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {canMoves && (
          <Card>
            <CardHeader>
              <CardTitle>Stock movement</CardTitle>
              <CardDescription>Units received vs. shipped, last 7 days</CardDescription>
            </CardHeader>
            <CardContent className="h-64">
              {movements.isLoading ? (
                <Skeleton className="h-full w-full" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={series}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border" />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis tickLine={false} axisLine={false} fontSize={12} width={32} />
                    <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8 }} />
                    <Bar dataKey="in" name="Stock in" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="out" name="Stock out" fill="var(--chart-5)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        )}

        {canProducts && (
          <Card>
            <CardHeader>
              <CardTitle>Needs restocking</CardTitle>
              <CardDescription>At or below reorder level</CardDescription>
            </CardHeader>
            <CardContent>
              {stats.low.length === 0 && !products.isLoading ? (
                <p className="text-sm text-muted-foreground">Everything is well stocked.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stats.low.slice(0, 6).map((p) => {
                      const s = stockStatus(p.total_quantity, p.reorder_level)
                      return (
                        <TableRow key={p.id}>
                          <TableCell className="font-medium">{p.name}</TableCell>
                          <TableCell className="text-right">{p.total_quantity}</TableCell>
                          <TableCell>
                            <Badge variant={s.variant}>{s.label}</Badge>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {canMoves && (
        <Card className="mt-4">
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Warehouse</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead>By</TableHead>
                  <TableHead>When</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(movements.data ?? []).slice(0, 8).map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="font-medium">{m.product_name}</TableCell>
                    <TableCell>{m.warehouse_name}</TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1 text-sm">
                        {m.type === "in" ? <ArrowDownToLine className="size-3.5 text-emerald-600" /> : <ArrowUpFromLine className="size-3.5 text-red-600" />}
                        {m.type === "in" ? "Added" : "Removed"}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">{m.quantity}</TableCell>
                    <TableCell>{m.user_name}</TableCell>
                    <TableCell className="text-muted-foreground">{when(m.created_at)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </>
  )
}

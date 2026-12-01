import { useState, type FormEvent } from "react"
import { ArrowDownToLine, ArrowUpFromLine, Minus, Plus } from "lucide-react"
import { toast } from "sonner"
import {
  useGetInventoryQuery,
  useGetMovementsQuery,
  useGetProductsQuery,
  useGetWarehousesQuery,
  useMoveStockMutation,
} from "@/store/apiSlice"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PageHeader, TableSkeleton, errMsg, stockStatus, when } from "@/components/shared"
import { useAuth } from "@/hooks/useAuth"
import { PERMISSIONS } from "@/lib/permissions"

type Target = { type: "in" | "out"; productId: string | null; warehouseId: string | null }
const ALL = "all"

function StockDialog({ target, onClose }: { target: Target | null; onClose: () => void }) {
  const { can } = useAuth()
  const [moveStock, { isLoading }] = useMoveStockMutation()
  const products = useGetProductsQuery(undefined, { skip: !target || !can(PERMISSIONS.PRODUCT_READ) })
  const warehouses = useGetWarehousesQuery(undefined, { skip: !target || !can(PERMISSIONS.WAREHOUSE_READ) })
  const inventory = useGetInventoryQuery(undefined, { skip: !target })

  const [qty, setQty] = useState("1")
  const [note, setNote] = useState("")
  // Selections are kept as overrides so they reset cleanly each time the dialog opens with a new target.
  const [override, setOverride] = useState<{ key: Target | null; productId?: string | null; warehouseId?: string | null }>({ key: null })
  const current = override.key === target ? override : { key: target }
  const productId = current.productId !== undefined ? current.productId : (target?.productId ?? null)
  const warehouseId = current.warehouseId !== undefined ? current.warehouseId : (target?.warehouseId ?? null)

  const adding = target?.type === "in"
  const onHand = inventory.data?.find((i) => String(i.product_id) === productId && String(i.warehouse_id) === warehouseId)?.quantity ?? 0

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!target || !productId || !warehouseId) return toast.error("Choose a product and a warehouse")
    try {
      const item = await moveStock({
        product_id: Number(productId),
        warehouse_id: Number(warehouseId),
        type: target.type,
        quantity: Math.floor(Number(qty)),
        note: note.trim(),
      }).unwrap()
      toast.success(`${adding ? "Added" : "Removed"} ${qty} × ${item.product_name} (${item.warehouse_name}) — now ${item.quantity}`)
      setQty("1")
      setNote("")
      onClose()
    } catch (err) {
      toast.error(errMsg(err))
    }
  }

  const productItems = (products.data ?? []).map((p) => ({ value: String(p.id), label: `${p.name} (${p.sku})` }))
  const warehouseItems = (warehouses.data ?? []).map((w) => ({ value: String(w.id), label: w.name }))

  return (
    <Dialog open={!!target} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{adding ? "Add stock" : "Remove stock"}</DialogTitle>
            <DialogDescription>
              {adding ? "Receive stock into a warehouse." : "Take stock out of a warehouse."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Product</Label>
            <Select value={productId} onValueChange={(v) => setOverride({ ...current, key: target, productId: v })} items={productItems}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select product" />
              </SelectTrigger>
              <SelectContent>
                {productItems.map((i) => (
                  <SelectItem key={i.value} value={i.value}>
                    {i.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Warehouse</Label>
            <Select value={warehouseId} onValueChange={(v) => setOverride({ ...current, key: target, warehouseId: v })} items={warehouseItems}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select warehouse" />
              </SelectTrigger>
              <SelectContent>
                {warehouseItems.map((i) => (
                  <SelectItem key={i.value} value={i.value}>
                    {i.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {productId && warehouseId && <p className="text-xs text-muted-foreground">Currently {onHand} on hand there.</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="mqty">Quantity</Label>
            <Input
              id="mqty"
              type="number"
              min="1"
              max={adding ? undefined : Math.max(onHand, 1)}
              step="1"
              required
              value={qty}
              onChange={(e) => setQty(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="mnote">Note (optional)</Label>
            <Input id="mnote" placeholder={adding ? "e.g. Supplier delivery" : "e.g. Customer order"} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant={adding ? "default" : "destructive"} disabled={isLoading}>
              {isLoading ? "Saving…" : adding ? "Add stock" : "Remove stock"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default function Inventory() {
  const { can } = useAuth()
  const canEdit = can(PERMISSIONS.INVENTORY_CREATE)
  const canPickTargets = can(PERMISSIONS.PRODUCT_READ) && can(PERMISSIONS.WAREHOUSE_READ)
  const [target, setTarget] = useState<Target | null>(null)
  const [warehouseFilter, setWarehouseFilter] = useState<string>(ALL)

  const warehouses = useGetWarehousesQuery(undefined, { skip: !can(PERMISSIONS.WAREHOUSE_READ) })
  const inventory = useGetInventoryQuery()
  const movements = useGetMovementsQuery()

  const filterItems = [{ value: ALL, label: "All warehouses" }, ...(warehouses.data ?? []).map((w) => ({ value: String(w.id), label: w.name }))]
  const rows = (inventory.data ?? []).filter((i) => warehouseFilter === ALL || String(i.warehouse_id) === warehouseFilter)
  const history = (movements.data ?? []).filter((m) => warehouseFilter === ALL || String(m.warehouse_id) === warehouseFilter)

  return (
    <>
      <PageHeader
        title="Inventory"
        description="Stock on hand in each warehouse, and every change made to it."
        actions={
          canEdit &&
          canPickTargets && (
            <>
              <Button variant="outline" onClick={() => setTarget({ type: "out", productId: null, warehouseId: null })}>
                <Minus /> Remove stock
              </Button>
              <Button onClick={() => setTarget({ type: "in", productId: null, warehouseId: null })}>
                <Plus /> Add stock
              </Button>
            </>
          )
        }
      />
      <Tabs defaultValue="stock">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabsList>
            <TabsTrigger value="stock">Stock levels</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>
          {filterItems.length > 1 && (
            <Select value={warehouseFilter} onValueChange={(v) => setWarehouseFilter(v ?? ALL)} items={filterItems}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {filterItems.map((i) => (
                  <SelectItem key={i.value} value={i.value}>
                    {i.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        <TabsContent value="stock">
          <Card>
            <CardContent>
              {inventory.isLoading ? (
                <TableSkeleton />
              ) : inventory.error ? (
                <p className="text-sm text-destructive">{errMsg(inventory.error)}</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Warehouse</TableHead>
                      <TableHead className="text-right">On hand</TableHead>
                      <TableHead>Status</TableHead>
                      {canEdit && <TableHead className="text-right">Adjust</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((i) => {
                      // Status per warehouse compares against the product's reorder level.
                      const s = stockStatus(i.quantity, i.reorder_level)
                      const key = `${i.product_id}-${i.warehouse_id}`
                      return (
                        <TableRow key={key}>
                          <TableCell className="font-medium">
                            {i.product_name}
                            <div className="font-mono text-xs text-muted-foreground">{i.sku}</div>
                          </TableCell>
                          <TableCell>{i.warehouse_name}</TableCell>
                          <TableCell className="text-right">{i.quantity}</TableCell>
                          <TableCell>
                            <Badge variant={s.variant}>{s.label}</Badge>
                          </TableCell>
                          {canEdit && (
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setTarget({ type: "in", productId: String(i.product_id), warehouseId: String(i.warehouse_id) })}
                                >
                                  <Plus /> Add
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled={i.quantity === 0}
                                  onClick={() => setTarget({ type: "out", productId: String(i.product_id), warehouseId: String(i.warehouse_id) })}
                                >
                                  <Minus /> Remove
                                </Button>
                              </div>
                            </TableCell>
                          )}
                        </TableRow>
                      )
                    })}
                    {rows.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={canEdit ? 5 : 4} className="py-8 text-center text-muted-foreground">
                          No stock recorded yet. Use “Add stock” to receive a product into a warehouse.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardContent>
              {movements.isLoading ? (
                <TableSkeleton />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>When</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead>Warehouse</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead>Note</TableHead>
                      <TableHead>By</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {history.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell className="text-muted-foreground">{when(m.created_at)}</TableCell>
                        <TableCell className="font-medium">{m.product_name}</TableCell>
                        <TableCell>{m.warehouse_name}</TableCell>
                        <TableCell>
                          <span className="inline-flex items-center gap-1 text-sm">
                            {m.type === "in" ? <ArrowDownToLine className="size-3.5 text-emerald-600" /> : <ArrowUpFromLine className="size-3.5 text-red-600" />}
                            {m.type === "in" ? "Added" : "Removed"}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">{m.quantity}</TableCell>
                        <TableCell className="text-muted-foreground">{m.note || "—"}</TableCell>
                        <TableCell>{m.user_name}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      <StockDialog target={target} onClose={() => setTarget(null)} />
    </>
  )
}

import { useState, type FormEvent } from "react"
import { ArrowDownToLine, ArrowUpFromLine, Minus, Plus } from "lucide-react"
import { toast } from "sonner"
import { useGetMovementsQuery, useGetProductsQuery, useMoveStockMutation } from "@/store/apiSlice"
import type { Product } from "@/api/types"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PageHeader, TableSkeleton, errMsg, stockStatus, when } from "@/components/shared"
import { useAuth } from "@/hooks/useAuth"
import { PERMISSIONS } from "@/lib/permissions"

type Target = { product: Product; type: "in" | "out" }

function StockDialog({ target, onClose }: { target: Target | null; onClose: () => void }) {
  const [moveStock, { isLoading: isPending }] = useMoveStockMutation()
  const [qty, setQty] = useState("1")
  const [note, setNote] = useState("")

  const adding = target?.type === "in"
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!target) return
    try {
      await moveStock({
        product_id: target.product.id,
        type: target.type,
        quantity: Math.floor(Number(qty)),
        note: note.trim(),
      }).unwrap()
      toast.success(`${adding ? "Added" : "Removed"} ${qty} × ${target.product.name}`)
      setQty("1")
      setNote("")
      onClose()
    } catch (err) {
      toast.error(errMsg(err))
    }
  }

  return (
    <Dialog open={!!target} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{adding ? "Add stock" : "Remove stock"}</DialogTitle>
            <DialogDescription>
              {target?.product.name} — currently {target?.product.quantity} in stock.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="mqty">Quantity</Label>
            <Input
              id="mqty"
              type="number"
              min="1"
              max={adding ? undefined : target?.product.quantity}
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
            <Button type="submit" variant={adding ? "default" : "destructive"} disabled={isPending}>
              {isPending ? "Saving…" : adding ? "Add stock" : "Remove stock"}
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
  const [target, setTarget] = useState<Target | null>(null)
  const products = useGetProductsQuery(undefined, { skip: !can(PERMISSIONS.PRODUCT_READ) })
  const movements = useGetMovementsQuery()

  return (
    <>
      <PageHeader title="Inventory" description="Adjust stock levels and review the movement history." />
      <Tabs defaultValue="stock">
        <TabsList>
          <TabsTrigger value="stock">Stock levels</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="stock">
          <Card>
            <CardContent>
              {!can(PERMISSIONS.PRODUCT_READ) ? (
                <p className="text-sm text-muted-foreground">You need the “View products” permission to see stock levels.</p>
              ) : products.isLoading ? (
                <TableSkeleton />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead className="text-right">On hand</TableHead>
                      <TableHead className="text-right">Reorder at</TableHead>
                      <TableHead>Status</TableHead>
                      {canEdit && <TableHead className="text-right">Adjust</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(products.data ?? []).map((p) => {
                      const s = stockStatus(p)
                      return (
                        <TableRow key={p.id}>
                          <TableCell className="font-medium">
                            {p.name}
                            <div className="font-mono text-xs text-muted-foreground">{p.sku}</div>
                          </TableCell>
                          <TableCell className="text-right">{p.quantity}</TableCell>
                          <TableCell className="text-right">{p.reorder_level}</TableCell>
                          <TableCell>
                            <Badge variant={s.variant}>{s.label}</Badge>
                          </TableCell>
                          {canEdit && (
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-2">
                                <Button size="sm" variant="outline" onClick={() => setTarget({ product: p, type: "in" })}>
                                  <Plus /> Add
                                </Button>
                                <Button size="sm" variant="outline" disabled={p.quantity === 0} onClick={() => setTarget({ product: p, type: "out" })}>
                                  <Minus /> Remove
                                </Button>
                              </div>
                            </TableCell>
                          )}
                        </TableRow>
                      )
                    })}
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
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Qty</TableHead>
                      <TableHead>Note</TableHead>
                      <TableHead>By</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(movements.data ?? []).map((m) => (
                      <TableRow key={m.id}>
                        <TableCell className="text-muted-foreground">{when(m.created_at)}</TableCell>
                        <TableCell className="font-medium">{m.product_name}</TableCell>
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

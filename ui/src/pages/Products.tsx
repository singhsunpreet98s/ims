import { useState, type FormEvent } from "react"
import { Pencil, Plus, Search } from "lucide-react"
import { toast } from "sonner"
import { useCreateProductMutation, useGetProductsQuery, useUpdateProductMutation } from "@/store/apiSlice"
import type { Product } from "@/api/types"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { PageHeader, TableSkeleton, errMsg, money, stockStatus } from "@/components/shared"
import { useAuth } from "@/hooks/useAuth"
import { PERMISSIONS } from "@/lib/permissions"

const empty = { sku: "", name: "", category: "", unit_price: "", reorder_level: "10" }

function NewProductDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [createProduct, { isLoading: isPending }] = useCreateProductMutation()
  const [f, setF] = useState(empty)
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })

  async function submit(e: FormEvent) {
    e.preventDefault()
    try {
      const p = await createProduct({
        sku: f.sku.trim(),
        name: f.name.trim(),
        category: f.category.trim() || "General",
        unit_price: Number(f.unit_price),
        reorder_level: Math.max(0, Math.floor(Number(f.reorder_level))),
      }).unwrap()
      toast.success(`Created ${p.name}`)
      setF(empty)
      onOpenChange(false)
    } catch (err) {
      toast.error(errMsg(err))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>New product</DialogTitle>
            <DialogDescription>Add a product to the catalogue. Stock is added per warehouse from the Inventory page.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="sku">SKU</Label>
              <Input id="sku" required value={f.sku} onChange={set("sku")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Input id="category" value={f.category} onChange={set("category")} />
            </div>
            <div className="col-span-2 space-y-2">
              <Label htmlFor="pname">Name</Label>
              <Input id="pname" required value={f.name} onChange={set("name")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="price">Unit price</Label>
              <Input id="price" type="number" min="0" step="0.01" required value={f.unit_price} onChange={set("unit_price")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="reorder">Reorder level</Label>
              <Input id="reorder" type="number" min="0" step="1" required value={f.reorder_level} onChange={set("reorder_level")} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Creating…" : "Create product"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function EditProductDialog({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const [updateProduct, { isLoading: isPending }] = useUpdateProductMutation()
  const [f, setF] = useState({ sku: "", name: "", category: "", unit_price: "", reorder_level: "" })
  const [loadedId, setLoadedId] = useState<number | null>(null)

  // Reset the form whenever a different product is opened.
  if (product && product.id !== loadedId) {
    setLoadedId(product.id)
    setF({
      sku: product.sku,
      name: product.name,
      category: product.category,
      unit_price: String(product.unit_price),
      reorder_level: String(product.reorder_level),
    })
  }
  if (!product && loadedId !== null) setLoadedId(null)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!product) return
    try {
      await updateProduct({
        id: product.id,
        sku: f.sku.trim(),
        name: f.name.trim(),
        category: f.category.trim() || "General",
        unit_price: Number(f.unit_price),
        reorder_level: Math.max(0, Math.floor(Number(f.reorder_level))),
      }).unwrap()
      toast.success("Product updated")
      onClose()
    } catch (err) {
      toast.error(errMsg(err))
    }
  }

  return (
    <Dialog open={!!product} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Edit product</DialogTitle>
            <DialogDescription>Stock levels are changed from the Inventory page.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="esku">SKU</Label>
              <Input id="esku" required value={f.sku} onChange={set("sku")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ecat">Category</Label>
              <Input id="ecat" value={f.category} onChange={set("category")} />
            </div>
            <div className="col-span-2 space-y-2">
              <Label htmlFor="ename">Name</Label>
              <Input id="ename" required value={f.name} onChange={set("name")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="eprice">Unit price</Label>
              <Input id="eprice" type="number" min="0" step="0.01" required value={f.unit_price} onChange={set("unit_price")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ereorder">Reorder level</Label>
              <Input id="ereorder" type="number" min="0" step="1" required value={f.reorder_level} onChange={set("reorder_level")} />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default function Products() {
  const { can } = useAuth()
  const [q, setQ] = useState("")
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const canEdit = can(PERMISSIONS.PRODUCT_CREATE)
  const { data, isLoading, error } = useGetProductsQuery()

  const rows = (data ?? []).filter((p) => `${p.name} ${p.sku} ${p.category}`.toLowerCase().includes(q.toLowerCase()))

  return (
    <>
      <PageHeader
        title="Products"
        description="Your product catalogue."
        actions={
          can(PERMISSIONS.PRODUCT_CREATE) && (
            <Button onClick={() => setOpen(true)}>
              <Plus /> New product
            </Button>
          )
        }
      />
      <Card>
        <CardContent className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
            <Input className="pl-8" placeholder="Search name, SKU, category…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          {isLoading ? (
            <TableSkeleton />
          ) : error ? (
            <p className="text-sm text-destructive">{errMsg(error)}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead className="text-right">Total stock</TableHead>
                  <TableHead>Status</TableHead>
                  {canEdit && <TableHead className="w-12" />}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((p) => {
                  const s = stockStatus(p.total_quantity, p.reorder_level)
                  return (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono text-xs">{p.sku}</TableCell>
                      <TableCell className="font-medium">{p.name}</TableCell>
                      <TableCell>{p.category}</TableCell>
                      <TableCell className="text-right">{money(p.unit_price)}</TableCell>
                      <TableCell className="text-right">{p.total_quantity}</TableCell>
                      <TableCell>
                        <Badge variant={s.variant}>{s.label}</Badge>
                      </TableCell>
                      {canEdit && (
                        <TableCell>
                          <Button variant="ghost" size="icon" aria-label={`Edit ${p.name}`} onClick={() => setEditing(p)}>
                            <Pencil />
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  )
                })}
                {rows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={canEdit ? 7 : 6} className="py-8 text-center text-muted-foreground">
                      No products found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <NewProductDialog open={open} onOpenChange={setOpen} />
      <EditProductDialog product={editing} onClose={() => setEditing(null)} />
    </>
  )
}

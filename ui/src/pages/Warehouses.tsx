import { useState, type FormEvent } from "react"
import { Plus, Warehouse as WarehouseIcon } from "lucide-react"
import { toast } from "sonner"
import { useCreateWarehouseMutation, useGetWarehousesQuery } from "@/store/apiSlice"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { PageHeader, TableSkeleton, errMsg } from "@/components/shared"
import { useAuth } from "@/hooks/useAuth"
import { PERMISSIONS } from "@/lib/permissions"

function NewWarehouseDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [createWarehouse, { isLoading }] = useCreateWarehouseMutation()
  const [name, setName] = useState("")
  const [location, setLocation] = useState("")

  async function submit(e: FormEvent) {
    e.preventDefault()
    try {
      const w = await createWarehouse({ name: name.trim(), location: location.trim() }).unwrap()
      toast.success(`Created ${w.name}`)
      setName("")
      setLocation("")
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
            <DialogTitle>New warehouse</DialogTitle>
            <DialogDescription>Stock is tracked separately in each warehouse.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="wname">Name</Label>
            <Input id="wname" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="wloc">Location</Label>
            <Input id="wloc" maxLength={255} placeholder="City, address…" value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Creating…" : "Create warehouse"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default function Warehouses() {
  const { can } = useAuth()
  const [open, setOpen] = useState(false)
  const { data, isLoading, error } = useGetWarehousesQuery()

  return (
    <>
      <PageHeader
        title="Warehouses"
        description="Locations where inventory is held."
        actions={
          can(PERMISSIONS.WAREHOUSE_CREATE) && (
            <Button onClick={() => setOpen(true)}>
              <Plus /> New warehouse
            </Button>
          )
        }
      />
      <Card>
        <CardContent>
          {isLoading ? (
            <TableSkeleton rows={3} />
          ) : error ? (
            <p className="text-sm text-destructive">{errMsg(error)}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead className="text-right">Products stocked</TableHead>
                  <TableHead className="text-right">Total units</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(data ?? []).map((w) => (
                  <TableRow key={w.id}>
                    <TableCell className="font-medium">
                      <span className="inline-flex items-center gap-2">
                        <WarehouseIcon className="size-4 text-muted-foreground" />
                        {w.name}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{w.location || "—"}</TableCell>
                    <TableCell className="text-right">{w.sku_count}</TableCell>
                    <TableCell className="text-right">{w.total_units.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
                {(data ?? []).length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                      No warehouses yet. Create one before adding stock.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <NewWarehouseDialog open={open} onOpenChange={setOpen} />
    </>
  )
}

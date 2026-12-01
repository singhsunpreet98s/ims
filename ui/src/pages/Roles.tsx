import { useState, type FormEvent } from "react"
import { useNavigate } from "react-router-dom"
import { Pencil, Plus } from "lucide-react"
import { toast } from "sonner"
import { useCreateRoleMutation, useGetRolesQuery } from "@/store/apiSlice"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { PageHeader, TableSkeleton, errMsg } from "@/components/shared"
import { useAuth } from "@/hooks/useAuth"
import { ALL_PERMISSIONS, PERMISSIONS } from "@/lib/permissions"

function NewRoleDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const navigate = useNavigate()
  const [createRole, { isLoading }] = useCreateRoleMutation()
  const [name, setName] = useState("")
  const [desc, setDesc] = useState("")

  async function submit(e: FormEvent) {
    e.preventDefault()
    try {
      const r = await createRole({ name: name.trim(), desc: desc.trim() }).unwrap()
      toast.success(`Role “${r.name}” created — now choose its permissions`)
      setName("")
      setDesc("")
      onOpenChange(false)
      navigate(`/roles/${r.id}`)
    } catch (err) {
      toast.error(errMsg(err))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>New role</DialogTitle>
            <DialogDescription>New roles start with no permissions; you'll set them next.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="rn">Name</Label>
            <Input id="rn" required minLength={2} maxLength={20} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rd">Description</Label>
            <Input id="rd" required minLength={10} maxLength={150} value={desc} onChange={(e) => setDesc(e.target.value)} />
            <p className="text-xs text-muted-foreground">10–150 characters.</p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Creating…" : "Create role"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default function Roles() {
  const { can } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const { data: roles, isLoading, error } = useGetRolesQuery()

  return (
    <>
      <PageHeader
        title="Roles"
        description="Roles decide what each user can see and do."
        actions={
          can(PERMISSIONS.USER_CREATE) && (
            <Button onClick={() => setOpen(true)}>
              <Plus /> Add role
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
                  <TableHead>Role</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Permissions</TableHead>
                  <TableHead className="w-24 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(roles ?? []).map((r) => (
                  <TableRow key={r.id} className="cursor-pointer" onClick={() => navigate(`/roles/${r.id}`)}>
                    <TableCell className="font-medium">
                      <span className="capitalize">{r.name}</span>
                      {r.is_system && (
                        <Badge variant="outline" className="ml-2">
                          system
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{r.description}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {r.permissions.length} of {ALL_PERMISSIONS.length}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Edit ${r.name}`}
                        onClick={(e) => {
                          e.stopPropagation()
                          navigate(`/roles/${r.id}`)
                        }}
                      >
                        <Pencil /> {can(PERMISSIONS.USER_CREATE) ? "Edit" : "View"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <NewRoleDialog open={open} onOpenChange={setOpen} />
    </>
  )
}

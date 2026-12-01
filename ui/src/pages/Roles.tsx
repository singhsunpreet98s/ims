import { Fragment, useState, type FormEvent } from "react"
import { Plus, Lock } from "lucide-react"
import { toast } from "sonner"
import { useCreateRoleMutation, useGetRolesQuery, useSetRolePermissionsMutation } from "@/store/apiSlice"
import type { Role } from "@/api/types"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { PageHeader, TableSkeleton, errMsg } from "@/components/shared"
import { useAuth } from "@/hooks/useAuth"
import { ALL_PERMISSIONS, PERMISSION_META, PERMISSIONS, type Permission } from "@/lib/permissions"

function NewRoleDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [createRole, { isLoading: isPending }] = useCreateRoleMutation()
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
            <DialogDescription>New roles start with no permissions.</DialogDescription>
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
            <Button type="submit" disabled={isPending}>
              Create role
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default function Roles() {
  const { can } = useAuth()
  const canEdit = can(PERMISSIONS.USER_CREATE)
  const [open, setOpen] = useState(false)
  const { data: roles, isLoading } = useGetRolesQuery()
  const [setPermissions, { isLoading: saving }] = useSetRolePermissionsMutation()

  async function toggle(role: Role, perm: Permission, on: boolean) {
    const next = on ? [...role.permissions, perm] : role.permissions.filter((p) => p !== perm)
    try {
      await setPermissions({ id: role.id, permissions: next }).unwrap()
    } catch (err) {
      toast.error(errMsg(err))
    }
  }

  const groups = ALL_PERMISSIONS.reduce<Record<string, Permission[]>>((acc, p) => {
    ;(acc[PERMISSION_META[p].group] ??= []).push(p)
    return acc
  }, {})

  return (
    <>
      <PageHeader
        title="Roles & Permissions"
        description="Control what each role can see and do."
        actions={
          canEdit && (
            <Button onClick={() => setOpen(true)}>
              <Plus /> New role
            </Button>
          )
        }
      />
      <Card>
        <CardHeader>
          <CardTitle>Permission matrix</CardTitle>
          <CardDescription>
            {canEdit ? "Changes save instantly." : "Read-only — you need the “Create users & roles” permission to edit."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <TableSkeleton rows={4} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Permission</TableHead>
                  {(roles ?? []).map((r) => (
                    <TableHead key={r.id} className="text-center">
                      <span className="capitalize">{r.name}</span>
                      {r.is_system && <Badge variant="outline" className="ml-1.5">system</Badge>}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {Object.entries(groups).map(([group, perms]) => (
                  <Fragment key={group}>
                    <TableRow className="bg-muted/50 hover:bg-muted/50">
                      <TableCell colSpan={(roles?.length ?? 0) + 1} className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {group}
                      </TableCell>
                    </TableRow>
                    {perms.map((p) => (
                      <TableRow key={p}>
                        <TableCell>
                          {PERMISSION_META[p].label}
                          <div className="font-mono text-xs text-muted-foreground">{p}</div>
                        </TableCell>
                        {(roles ?? []).map((r) => {
                          // Lock the built-in admin role so the workspace can't be locked out.
                          const locked = r.name === "admin" && r.is_system
                          return (
                            <TableCell key={r.id} className="text-center">
                              {locked ? (
                                <Lock className="mx-auto size-3.5 text-muted-foreground" />
                              ) : (
                                <Checkbox
                                  className="mx-auto"
                                  disabled={!canEdit || saving}
                                  checked={r.permissions.includes(p)}
                                  onCheckedChange={(v) => toggle(r, p, v === true)}
                                  aria-label={`${r.name}: ${PERMISSION_META[p].label}`}
                                />
                              )}
                            </TableCell>
                          )
                        })}
                      </TableRow>
                    ))}
                  </Fragment>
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

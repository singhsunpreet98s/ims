import { useState, type FormEvent } from "react"
import { UserPlus } from "lucide-react"
import { toast } from "sonner"
import { useCreateUserMutation, useGetRolesQuery, useGetUsersQuery } from "@/store/apiSlice"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { PageHeader, TableSkeleton, errMsg } from "@/components/shared"
import { useAuth } from "@/hooks/useAuth"
import { PERMISSIONS } from "@/lib/permissions"

const empty = { first_name: "", last_name: "", email: "", password: "" }

function NewUserDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const roles = useGetRolesQuery()
  const [createUser, { isLoading: isPending }] = useCreateUserMutation()
  const [f, setF] = useState(empty)
  const [roleId, setRoleId] = useState<string | null>(null)
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!roleId) return toast.error("Choose a role")
    try {
      const u = await createUser({ ...f, role_id: Number(roleId) }).unwrap()
      toast.success(`Created ${u.email}`)
      setF(empty)
      setRoleId(null)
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
            <DialogTitle>Create user</DialogTitle>
            <DialogDescription>The user can sign in immediately with these credentials.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="fn">First name</Label>
              <Input id="fn" required maxLength={50} value={f.first_name} onChange={set("first_name")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ln">Last name</Label>
              <Input id="ln" required maxLength={50} value={f.last_name} onChange={set("last_name")} />
            </div>
            <div className="col-span-2 space-y-2">
              <Label htmlFor="em">Email</Label>
              <Input id="em" type="email" required value={f.email} onChange={set("email")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pw">Password</Label>
              <Input id="pw" type="password" required minLength={6} value={f.password} onChange={set("password")} />
            </div>
            <div className="space-y-2">
              <Label>Role</Label>
              <Select
                value={roleId}
                onValueChange={setRoleId}
                items={(roles.data ?? []).map((r) => ({ value: String(r.id), label: r.name }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  {(roles.data ?? []).map((r) => (
                    <SelectItem key={r.id} value={String(r.id)}>
                      {r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Creating…" : "Create user"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default function Users() {
  const { can } = useAuth()
  const [open, setOpen] = useState(false)
  const users = useGetUsersQuery()
  const roles = useGetRolesQuery()
  const roleName = (id: number) => roles.data?.find((r) => r.id === id)?.name ?? `#${id}`

  return (
    <>
      <PageHeader
        title="Users"
        description="People with access to this workspace."
        actions={
          can(PERMISSIONS.USER_CREATE) && (
            <Button onClick={() => setOpen(true)}>
              <UserPlus /> New user
            </Button>
          )
        }
      />
      <Card>
        <CardContent>
          {users.isLoading ? (
            <TableSkeleton />
          ) : users.error ? (
            <p className="text-sm text-destructive">{errMsg(users.error)}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(users.data ?? []).map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">
                      {u.first_name} {u.last_name}
                    </TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="capitalize">
                        {roleName(u.role_id)}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <NewUserDialog open={open} onOpenChange={setOpen} />
    </>
  )
}

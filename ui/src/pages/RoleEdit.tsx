import { useState } from "react"
import { Link, useParams } from "react-router-dom"
import { ArrowLeft, Lock } from "lucide-react"
import { toast } from "sonner"
import { useGetRolesQuery, useSetRolePermissionsMutation } from "@/store/apiSlice"
import type { Role } from "@/api/types"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { PageHeader, errMsg } from "@/components/shared"
import { useAuth } from "@/hooks/useAuth"
import { ALL_PERMISSIONS, PERMISSIONS, PERMISSION_META, type Permission } from "@/lib/permissions"

const groups = ALL_PERMISSIONS.reduce<Record<string, Permission[]>>((acc, p) => {
  ;(acc[PERMISSION_META[p].group] ??= []).push(p)
  return acc
}, {})

function RoleEditor({ role, canEdit }: { role: Role; canEdit: boolean }) {
  const [setPermissions, { isLoading: saving }] = useSetRolePermissionsMutation()
  const [draft, setDraft] = useState<Set<string>>(() => new Set(role.permissions))

  // The built-in admin role is locked so the workspace can never be left without an administrator.
  const locked = role.is_system && role.name === "admin"
  const readOnly = !canEdit || locked
  const dirty = draft.size !== role.permissions.length || role.permissions.some((p) => !draft.has(p))

  function toggle(perm: Permission, on: boolean) {
    setDraft((d) => {
      const next = new Set(d)
      if (on) next.add(perm)
      else next.delete(perm)
      return next
    })
  }

  async function save() {
    try {
      await setPermissions({ id: role.id, permissions: ALL_PERMISSIONS.filter((p) => draft.has(p)) }).unwrap()
      toast.success(`Permissions saved for “${role.name}”`)
    } catch (err) {
      toast.error(errMsg(err))
    }
  }

  return (
    <>
      {locked && (
        <p className="mb-4 flex items-center gap-2 rounded-md bg-muted p-3 text-sm text-muted-foreground">
          <Lock className="size-4" /> The system admin role always has every permission and can't be changed.
        </p>
      )}
      {!canEdit && !locked && (
        <p className="mb-4 rounded-md bg-muted p-3 text-sm text-muted-foreground">
          View only — you need the “Create users & roles” permission to edit roles.
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {Object.entries(groups).map(([group, perms]) => (
          <Card key={group}>
            <CardHeader>
              <CardTitle>{group}</CardTitle>
              <CardDescription>
                {perms.filter((p) => draft.has(p)).length} of {perms.length} enabled
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {perms.map((p) => (
                <div key={p} className="flex items-center justify-between gap-4">
                  <Label htmlFor={`perm-${p}`} className="flex flex-col items-start gap-0.5 font-normal">
                    <span className="font-medium">{PERMISSION_META[p].label}</span>
                    <span className="font-mono text-xs text-muted-foreground">{p}</span>
                  </Label>
                  <Switch
                    id={`perm-${p}`}
                    checked={draft.has(p)}
                    disabled={readOnly || saving}
                    onCheckedChange={(v) => toggle(p, v)}
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>

      {!readOnly && (
        <div className="sticky bottom-4 mt-6 flex items-center justify-end gap-2 rounded-lg border bg-background/95 p-3 shadow-sm backdrop-blur">
          <span className="mr-auto text-sm text-muted-foreground">{dirty ? "You have unsaved changes" : "All changes saved"}</span>
          <Button variant="outline" disabled={!dirty || saving} onClick={() => setDraft(new Set(role.permissions))}>
            Reset
          </Button>
          <Button disabled={!dirty || saving} onClick={save}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      )}
    </>
  )
}

export default function RoleEdit() {
  const { id } = useParams()
  const { can } = useAuth()
  const { data: roles, isLoading } = useGetRolesQuery()
  const role = roles?.find((r) => String(r.id) === id)

  return (
    <>
      <Button variant="ghost" size="sm" className="mb-2 -ml-2" render={<Link to="/roles" />}>
        <ArrowLeft /> Roles
      </Button>
      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : !role ? (
        <p className="text-sm text-muted-foreground">Role not found.</p>
      ) : (
        <>
          <PageHeader
            title={role.name}
            description={role.description}
            actions={role.is_system && <Badge variant="outline">system role</Badge>}
          />
          {/* key resets the draft when switching to another role */}
          <RoleEditor key={role.id} role={role} canEdit={can(PERMISSIONS.USER_CREATE)} />
        </>
      )}
    </>
  )
}

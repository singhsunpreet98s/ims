import { useCallback, useMemo } from "react"
import { api, useGetMeQuery, useGetRolesQuery, useLoginMutation } from "@/store/apiSlice"
import { clearToken, setToken } from "@/store/authSlice"
import { useAppDispatch, useAppSelector } from "@/store"
import type { Permission } from "@/lib/permissions"

/**
 * Single entry point for auth state: token lives in the Redux auth slice, the user comes from
 * GET /auth/me and permissions from the user's role (GET /user/roles, since /auth/me has none).
 */
export function useAuth() {
  const dispatch = useAppDispatch()
  const token = useAppSelector((s) => s.auth.token)
  const [loginMutation] = useLoginMutation()
  const me = useGetMeQuery(undefined, { skip: !token })
  const roles = useGetRolesQuery(undefined, { skip: !token })

  const user = token ? (me.data ?? null) : null
  const role = user ? (roles.data?.find((r) => r.id === user.role_id) ?? null) : null
  const loading = !!token && (me.isLoading || roles.isLoading)

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await loginMutation({ email, password }).unwrap()
      dispatch(api.util.resetApiState()) // drop any cache left from a previous user
      dispatch(setToken(res.token))
    },
    [loginMutation, dispatch],
  )

  const logout = useCallback(() => {
    dispatch(clearToken())
    dispatch(api.util.resetApiState())
  }, [dispatch])

  const permissions = useMemo(() => new Set<string>(role?.permissions ?? []), [role])
  const can = useCallback((...perms: Permission[]) => perms.every((p) => permissions.has(p)), [permissions])

  return { user, role, permissions, loading, isAuthenticated: !!user, login, logout, can }
}

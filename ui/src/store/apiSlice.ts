import { createApi, fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from "@reduxjs/toolkit/query/react"
import type { Permission } from "@/lib/permissions"
import type { LoginResult, NewProduct, NewUser, Product, Role, StockMovement, User } from "@/api/types"
import { clearToken } from "./authSlice"

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api/v1"

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_URL,
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as { auth: { token: string | null } }).auth.token
    if (token) headers.set("Authorization", `Bearer ${token}`)
    return headers
  },
})

// Sign the user out on any 401 from an authenticated request (not on bad login credentials).
const baseQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, api, extra) => {
  const result = await rawBaseQuery(args, api, extra)
  const url = typeof args === "string" ? args : args.url
  if (result.error?.status === 401 && !url.startsWith("/auth/login")) api.dispatch(clearToken())
  return result
}

// Backend serialises role.permissions as [{role_id, permission}]; flatten to strings.
type RawRole = Omit<Role, "permissions"> & { permissions: (string | { permission: string })[] }
const normRole = (r: RawRole): Role => ({
  ...r,
  permissions: (r.permissions ?? []).map((p) => (typeof p === "string" ? p : p.permission)) as Permission[],
})

/**
 * Backend endpoints that exist today: /auth/login, /auth/me, /auth/register, /user/roles, /user/roles/{id}/permissions.
 * Those marked TODO(backend) are the contract the UI expects but the API doesn't expose yet.
 */
export const api = createApi({
  reducerPath: "api",
  baseQuery,
  tagTypes: ["Me", "Role", "User", "Product", "Movement"],
  endpoints: (b) => ({
    // login takes query params, not a JSON body
    login: b.mutation<LoginResult, { email: string; password: string }>({
      query: (params) => ({ url: "/auth/login", method: "POST", params }),
    }),
    getMe: b.query<User, void>({
      query: () => "/auth/me",
      transformResponse: (res: { data: User }) => res.data,
      providesTags: ["Me"],
    }),

    getRoles: b.query<Role[], void>({
      query: () => "/user/roles",
      transformResponse: (res: RawRole[]) => res.map(normRole),
      providesTags: ["Role"],
    }),
    createRole: b.mutation<Role, { name: string; desc: string }>({
      query: (body) => ({ url: "/user/roles", method: "POST", body }),
      invalidatesTags: ["Role"],
    }),
    setRolePermissions: b.mutation<Role, { id: number; permissions: Permission[] }>({
      query: ({ id, permissions }) => ({ url: `/user/roles/${id}/permissions`, method: "PUT", body: permissions }),
      invalidatesTags: ["Role"],
    }),

    // TODO(backend): GET /user
    getUsers: b.query<User[], void>({ query: () => "/user", providesTags: ["User"] }),
    // existing register endpoint; response token is ignored so the admin stays signed in
    createUser: b.mutation<User, NewUser>({
      query: (body) => ({ url: "/auth/register", method: "POST", body }),
      transformResponse: (res: { user: User }) => res.user,
      invalidatesTags: ["User"],
    }),

    // TODO(backend): GET/POST /products
    getProducts: b.query<Product[], void>({ query: () => "/products", providesTags: ["Product"] }),
    createProduct: b.mutation<Product, NewProduct>({
      query: (body) => ({ url: "/products", method: "POST", body }),
      invalidatesTags: ["Product", "Movement"],
    }),

    // TODO(backend): GET/POST /inventory/movements
    getMovements: b.query<StockMovement[], void>({ query: () => "/inventory/movements", providesTags: ["Movement"] }),
    moveStock: b.mutation<Product, { product_id: number; type: "in" | "out"; quantity: number; note: string }>({
      query: (body) => ({ url: "/inventory/movements", method: "POST", body }),
      invalidatesTags: ["Product", "Movement"],
    }),
  }),
})

export const {
  useLoginMutation,
  useGetMeQuery,
  useGetRolesQuery,
  useCreateRoleMutation,
  useSetRolePermissionsMutation,
  useGetUsersQuery,
  useCreateUserMutation,
  useGetProductsQuery,
  useCreateProductMutation,
  useGetMovementsQuery,
  useMoveStockMutation,
} = api

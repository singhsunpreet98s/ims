import { createApi, fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from "@reduxjs/toolkit/query/react"
import type { Permission } from "@/lib/permissions"
import type {
  InventoryItem,
  LoginResult,
  NewMovement,
  NewProduct,
  NewUser,
  NewWarehouse,
  Product,
  Role,
  StockMovement,
  User,
  Warehouse,
} from "@/api/types"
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

/** Endpoints map 1:1 to the FastAPI routes under /api/v1 (OpenAPI docs at /api/v1/docs). */
export const api = createApi({
  reducerPath: "api",
  baseQuery,
  tagTypes: ["Me", "Role", "User", "Warehouse", "Product", "Inventory", "Movement"],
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

    getUsers: b.query<User[], void>({ query: () => "/user", providesTags: ["User"] }),
    createUser: b.mutation<User, NewUser>({
      query: (body) => ({ url: "/user", method: "POST", body }),
      invalidatesTags: ["User"],
    }),

    // GET/POST /warehouses
    getWarehouses: b.query<Warehouse[], void>({ query: () => "/warehouses", providesTags: ["Warehouse"] }),
    createWarehouse: b.mutation<Warehouse, NewWarehouse>({
      query: (body) => ({ url: "/warehouses", method: "POST", body }),
      invalidatesTags: ["Warehouse"],
    }),

    // GET/POST /products, PATCH /products/{id}. total_quantity is summed across warehouses.
    getProducts: b.query<Product[], void>({ query: () => "/products", providesTags: ["Product"] }),
    createProduct: b.mutation<Product, NewProduct>({
      query: (body) => ({ url: "/products", method: "POST", body }),
      invalidatesTags: ["Product"],
    }),
    updateProduct: b.mutation<Product, { id: number } & Partial<NewProduct>>({
      query: ({ id, ...body }) => ({ url: `/products/${id}`, method: "PATCH", body }),
      invalidatesTags: ["Product", "Inventory"],
    }),

    // GET /inventory (product x warehouse), GET/POST /inventory/movements
    getInventory: b.query<InventoryItem[], void>({ query: () => "/inventory", providesTags: ["Inventory"] }),
    getMovements: b.query<StockMovement[], void>({ query: () => "/inventory/movements", providesTags: ["Movement"] }),
    moveStock: b.mutation<InventoryItem, NewMovement>({
      query: (body) => ({ url: "/inventory/movements", method: "POST", body }),
      invalidatesTags: ["Product", "Inventory", "Movement", "Warehouse"],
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
  useGetWarehousesQuery,
  useCreateWarehouseMutation,
  useGetProductsQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useGetInventoryQuery,
  useGetMovementsQuery,
  useMoveStockMutation,
} = api

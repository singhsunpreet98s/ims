# IMS – Inventory Management System

Single-tenant inventory system with RBAC. An **admin** creates users and manages roles; **users** add products and maintain inventory (add / remove stock).

## Layout

| Path | What |
|---|---|
| `app/`, `main.py`, `migrations/` | FastAPI + SQLAlchemy (async, MySQL via aiomysql) + Alembic backend. Python >= 3.14, managed with `uv`. |
| `ui/` | React 19 + TypeScript + Vite frontend, Tailwind v4, shadcn/ui, Redux Toolkit (RTK Query), React Router. |

## Commands

Backend (repo root): `uv run python main.py` (http://localhost:8000, docs at `/api/v1/docs`), `uv run alembic upgrade head`.

Frontend (`ui/`): `npm run dev` (http://localhost:5173), `npm run build` (typechecks too), `npm run lint` (typecheck only).

## RBAC model

- Roles own a set of permission strings (`role_permissions` table). Users have exactly one `role_id`.
- Permissions are defined in `app/core/permissions.py` and **mirrored by hand** in `ui/src/lib/permissions.ts` — change both together. The backend value `inventory_read` (underscore, unlike the dotted others) is mirrored as-is.
- System roles `admin` (all permissions) and `user` (inventory.*) are seeded by migration `280422d3a389`. The UI locks the system admin column in the permission matrix.
- Backend enforces via `Requires(...)` / `require_permission` in `app/api/v1/deps.py`; the UI only hides/guards for UX — never rely on it for security.
- Stock add/remove is gated by `inventory.create`; viewing by `inventory_read`; product creation by `product.create`; user/role management by `user.create`.

## Frontend conventions (`ui/`)

- Path alias `@/` → `ui/src/`.
- shadcn style is **base-nova (Base UI, not Radix)**: use the `render={...}` prop instead of `asChild`; `Select` takes an `items` prop so `SelectValue` shows labels. Add components with `npx shadcn@latest add <name>`; avoid hand-editing `src/components/ui/*`.
- All HTTP goes through RTK Query: endpoints live in `src/store/apiSlice.ts` (hooks like `useGetProductsQuery`); pages never call `fetch`. Use `.unwrap()` in try/catch and `errMsg(err)` (src/components/shared.tsx) to show backend `{error:{message}}` text. Mutations invalidate tags (`Product`, `Inventory`, `Movement`, `Warehouse`, `Role`, `User`).
- Auth: token lives in the Redux `auth` slice (`src/store/authSlice.ts`, persisted to `localStorage["ims.token"]`). **Always use the `useAuth()` hook** (`src/hooks/useAuth.ts`) for `user`, `role`, `loading`, `login`, `logout`, `can(perm)`; `<RequirePermission>` guards routes. Any 401 on an authenticated call clears the token.
- Env: `VITE_API_URL` (default `http://localhost:8000/api/v1`).


## Domain model

- **Warehouse** — a stock location (`warehouses`).
- **Product** — catalogue entry only (sku, name, category, unit_price, reorder_level). It holds no stock.
- **Inventory** — on-hand `quantity` of one product in one warehouse (`inventory`, unique per product+warehouse). A product's total is the sum across warehouses; `reorder_level` is compared against that total.
- **StockMovement** — append-only ledger (`stock_movements`): product, warehouse, user, `in`/`out`, quantity, note.

Flow: create warehouses -> create products -> add stock into a warehouse (first add creates the inventory row) -> remove stock as it ships.

## Backend integration

The UI talks to the real backend only. Routes (all under `/api/v1`; required permission in the right column):

| Route | Permission |
|---|---|
| `POST /auth/login` (email + password as **query params**), `GET /auth/me` | public / any signed-in user |
| `GET /user`, `POST /user` | `user.read` / `user.create` |
| `GET /user/roles` | none (currently unauthenticated) |
| `POST /user/roles`, `PUT /user/roles/{id}/permissions` | `user.create` |
| `GET /warehouses`, `GET /warehouses/{id}` (with `sku_count`, `total_units`) | `warehouse.read` |
| `POST /warehouses` | `warehouse.create` |
| `GET /products`, `GET /products/{id}` (with `total_quantity`) | `product.read` |
| `POST /products` (no stock), `PATCH /products/{id}` | `product.create` |
| `GET /inventory?warehouse_id=&product_id=` (product x warehouse rows) | `inventory_read` |
| `GET /inventory/movements?product_id=&warehouse_id=&limit=` | `inventory_read` |
| `POST /inventory/movements` `{product_id, warehouse_id, type: "in"/"out", quantity, note}` returns the updated inventory row | `inventory.create` |

Layering: endpoint -> service -> repository (`app/api/v1/endpoints`, `app/services`, `app/repositories`). Permissions are enforced with `Requires(Permission.X)` params.

Stock changes lock the **product** row (`SELECT ... FOR UPDATE`, which also serialises first-time inventory-row creation), then update `inventory` and insert a `stock_movements` row in one transaction. "out" beyond that warehouse's on-hand returns 409. `inventory.quantity` must only change via `InventoryService.move_stock`.

Migrations: `uv run alembic upgrade head`. `b7c1e9a4d2f0` adds products and stock_movements; `c4d8f2a61b93` adds warehouses and inventory, moves any existing `products.quantity` into a default "Main Warehouse", and grants the new warehouse permissions to the system roles.

Known gaps: `POST /auth/register` is open and accepts any `role_id` (privilege escalation; lock down or remove); `GET /user/roles` is unauthenticated; `/auth/me` does not return permissions (UI derives them from `GET /user/roles`); CORS is `*`; there is no warehouse-to-warehouse transfer or warehouse edit/delete yet; `categories` / `product_variants` model files are unused and unmapped.

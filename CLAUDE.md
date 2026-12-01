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
- All HTTP goes through RTK Query: endpoints live in `src/store/apiSlice.ts` (hooks like `useGetProductsQuery`); pages never call `fetch`. Use `.unwrap()` in try/catch and `errMsg(err)` (src/components/shared.tsx) to show backend `{error:{message}}` text. Mutations invalidate tags (`Product`, `Movement`, `Role`, `User`).
- Auth: token lives in the Redux `auth` slice (`src/store/authSlice.ts`, persisted to `localStorage["ims.token"]`). **Always use the `useAuth()` hook** (`src/hooks/useAuth.ts`) for `user`, `role`, `loading`, `login`, `logout`, `can(perm)`; `<RequirePermission>` guards routes. Any 401 on an authenticated call clears the token.
- Env: `VITE_API_URL` (default `http://localhost:8000/api/v1`).

## Backend integration

The UI talks to the real backend only (mock mode was removed). Backend endpoints that exist: `/auth/login` (email+password as **query params**), `/auth/me`, `/auth/register`, `/user/roles` (GET/POST), `/user/roles/{id}/permissions` (PUT).

**Not built yet** (the UI already expects them; marked `TODO(backend)` in `ui/src/store/apiSlice.ts`):
- `GET /user` — list users
- `GET/POST /products` — UI product shape is `sku, name, category, unit_price, quantity, reorder_level` (the current `Product` model only has `name` + `warehouse_id`)
- `GET/POST /inventory/movements` — POST `{product_id, type: "in"|"out", quantity, note}` returns the updated product; GET returns `{id, product_id, product_name, type, quantity, note, user_name, created_at}`
- `/auth/me` should ideally return the role's permissions (the UI currently derives them from `GET /user/roles`, which has no permission check today).
- CORS is `*`; tighten for production.

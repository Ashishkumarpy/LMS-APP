# Web & Super Admin Console

Next.js 16 application combining the public LMS website (`/`) and the multi-tenant **Super Admin & Tenant Admin Console** (`/admin/*`). Built with Tailwind CSS v4, **shadcn/ui**, **Framer Motion**, Redux Toolkit Query, NextAuth (Google & GitHub), MUI DataGrid, and Recharts.

## Commands

```bash
npm install
npm run dev
npm run build
npm start
```

Default local URL: `http://localhost:3000`

## Environment

Use `admin/.env` or `admin/.env.local`:

```env
NEXT_PUBLIC_SERVER_URI=http://localhost:8000/api/v1
NEXT_PUBLIC_SOCKET_SERVER_URI=http://localhost:8000
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret
NEXTAUTH_SECRET=your_random_nextauth_secret
```

## Routes & Folder Map

- `app/page.tsx` — Integrated public website (live course catalog, category filters, security architecture, FAQ, and OAuth/email `AuthModal`).
- `app/admin/` — Admin & Super Admin console routes:
  - `/admin` — Product & analytics overview
  - `/admin/tenants` — Multi-tenant organizations, quotas, status toggles, and console tenant scoping
  - `/admin/security` — Active Devices & Sessions (remote revoke), Connected Accounts (Google/GitHub/Credentials), and Activity History
  - `/admin/audit-logs` — Filterable, paginated security audit trail with CSV export
  - `/admin/users`, `/admin/courses`, `/admin/create-course`, `/admin/invoices`, `/admin/team`, `/admin/hero`, `/admin/faq`, `/admin/categories`
- `components/ui/` — shadcn/ui primitives (`button`, `card`, `badge`, `input`, `dialog`, `tabs`).
- `pages/api/auth/[...nextauth].ts` — NextAuth Google & GitHub providers passing `idToken` / `accessToken` for backend verification.
- `redux/features/` — RTK Query slices (`apiSlice`, `authApi`, `superAdminApi`, `coursesApi`, `ordersApi`, etc.) with automatic `x-tenant-id` scoping and 401 refresh retry.

## Console Access Roles

Allowed console roles: `super_admin`, `tenant_admin`, `admin`, and `instructor`:

```json
{ "role": "super_admin", "isVerified": true }
```

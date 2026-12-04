# Server

Hardened Express + TypeScript API for the multi-tenant LMS platform. Handles authentication, verified Google & GitHub OAuth, RBAC & tenant isolation, active device sessions, audit logging, courses, verified Stripe orders, notifications, analytics, and Socket.IO.

## Main Entry Points

- `server.ts` — loads env, configures Cloudinary, connects MongoDB, initializes Socket.IO, and starts HTTP.
- `app.ts` — configures `helmet`, strict `ORIGIN` CORS, `rateLimit`, JSON parsing, `/api/v1` routes, and error middleware.
- `socketServer.ts` — JWT-authenticated Socket.IO server with tenant-scoped and admin rooms.

## Core Modules

- `models/` — `User`, `Tenant`, `Session`, `AuditLog`, `Course`, `Order`, `Notification`, `Layout`.
- `middleware/auth.ts` — `isAuthenticated` (`jwt.verify` + Redis/DB session revocation check), `authorizeRoles`, `requirePermission`, and `getTenantFilter`.
- `utils/oauth.ts` — server-side verification for Google (`idToken`/`accessToken`) and GitHub (`accessToken` + verified primary email).
- `utils/auditLogger.ts` — sanitized `AuditLog` writer, client IP extraction, and User-Agent device parser.
- `controllers/session.controller.ts` & `routes/session.route.ts` — `/auth/sessions`, `/auth/connected-accounts`, `/auth/history`.
- `controllers/superAdmin.controller.ts` & `routes/superAdmin.route.ts` — `/super-admin/overview`, `/super-admin/tenants`, `/super-admin/audit-logs`, `/super-admin/sessions`.

## Commands

```bash
npm install
npm run dev
npm run build
npm start
```

## Environment

Configure `server/.env` (never commit `.env`):

- `PORT`, `ORIGIN`, `FRONTEND_URL`
- `MONGODB_URI`
- `REDIS_URL` (or `REDIS_HOST`, `REDIS_PORT`, `REDIS_USERNAME`, `REDIS_PASSWORD`)
- `ACCESS_TOKEN`, `REFRESH_TOKEN`, `ACTIVATION_SECRET`
- `GOOGLE_CLIENT_ID`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_MAIL`, `SMTP_PASSWORD`
- `CLOUD_NAME`, `CLOUD_API_KEY`, `CLOUD_SECRET_KEY`
- `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`
- `VDOCIPHER_API_SECRET`

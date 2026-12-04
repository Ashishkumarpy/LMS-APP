# LMS App

Multi-tenant Learning Management System split into three main runtimes:

- [`server/`](server/) — Hardened Express 5 + TypeScript API with MongoDB, Redis, Stripe, Cloudinary, Socket.IO, Multi-Tenant Isolation, RBAC, Verified Google & GitHub OAuth, Active Device Sessions, and Audit Logging.
- [`admin/`](admin/) — Integrated Next.js 16 Public Web Portal (`/`) and Admin / Super Admin Console (`/admin/*`) built with Tailwind CSS v4, shadcn/ui, MUI X DataGrid, Framer Motion, Recharts, Redux Toolkit Query, and NextAuth.
- [`client/`](client/) — Expo Router React Native mobile app (Android, iOS, Web) for learners.

> **Note:** The `client/` folder also contains legacy copied `admin/` and `server/` directories. Always use `admin/` and `server/` at the repository root.

---

## Key Platform Capabilities

- **Authentication & OAuth:** Verified JWT (`jwt.verify`), refresh-token rotation with reuse detection, 6-digit email activation OTP, password reset, and server-side verified **Google & GitHub OAuth** with Connected Accounts linking/unlinking.
- **Multi-Tenant Isolation & RBAC:** Organization-scoped data boundaries (`Tenant` model + `x-tenant-id` header scoping) with `super_admin`, `tenant_admin`, `admin`, `instructor`, and `user` roles and a granular `ROLE_PERMISSIONS` matrix.
- **Security & Governance:** Active Device & Session tracking (OS, browser, IP, remote revocation), immutable `AuditLog` trail with CSV export, `helmet` security headers, strict CORS, and API/auth rate limiting.
- **Verified Payments & Content:** Server-side Stripe PaymentIntent verification (`create-order` / `create-mobile-order`), authenticated VdoCipher video OTPs, Cloudinary media uploads, Redis caching, and Socket.IO real-time notifications.

---

## Folder & Feature Breakdown

### 1. `server/` — Backend API & Real-Time Engine

Express 5 + TypeScript backend (`server/app.ts`, `server/socketServer.ts`) mounted under `/api/v1` with a `/test` health check endpoint.

- **`routes/` & `controllers/`**
  - **Users & Auth (`user.route.ts`, `user.controller.ts`):** Registration with 6-digit email activation OTP, login, social auth (`POST /social-auth`), forgot/reset password, refresh-token rotation (`GET`/`POST /refresh`), logout, profile/password/avatar updates, and admin user management (`get-users`, `update-user`, `delete-user`).
  - **Sessions & Connected Accounts (`session.route.ts`, `session.controller.ts`):** Active device session listing (`GET /auth/sessions`), individual and bulk other-session revocation (`DELETE /auth/sessions/:sessionId`, `DELETE /auth/sessions`), OAuth Connected Accounts (`GET/POST/DELETE /auth/connected-accounts`), and personal auth history (`GET /auth/history`).
  - **Super Admin & Tenants (`superAdmin.route.ts`, `superAdmin.controller.ts`):** Platform overview (`GET /super-admin/overview`), tenant CRUD (`GET/POST /super-admin/tenants`, `PATCH /super-admin/tenants/:id`), audit log queries (`GET /super-admin/audit-logs`), and admin session inspection/revocation (`GET/DELETE /super-admin/sessions`).
  - **Courses (`course.route.ts`, `course.controller.ts`):** Course creation, editing, deletion, public catalog (`get-courses`, `get-course/:id`), admin/instructor catalog (`get-admin-courses`), enrolled course content (`get-course-content/:id`), lesson Q&A (`add-question`, `add-answer`), course reviews & replies (`add-review/:id`, `add-reply`), and VdoCipher video OTP generation (`POST /getVdoCipherOTP`).
  - **Orders & Payments (`order.route.ts`, `order.controller.ts`):** Stripe publishable key (`GET /payment/stripepublishablekey`), PaymentIntent creation (`POST /payment`), web & mobile order creation (`POST /create-order`, `POST /create-mobile-order`), and admin order listing (`GET /get-orders`).
  - **Analytics (`analytics.route.ts`, `analytics.controller.ts`):** 12-month analytics for users (`get-users-analytics`), orders (`get-orders-analytics`), and courses (`get-courses-analytics`).
  - **Layout CMS (`layout.route.ts`, `layout.controller.ts`):** Dynamic creation, editing, and retrieval by type (`Banner`, `FAQ`, `Categories`).
  - **Notifications (`notification.route.ts`, `notification.controller.ts`):** Admin notification feed (`get-all-notifications`), mark-as-read (`update-notification/:id`), and `node-cron` scheduled cleanup of read notifications older than 30 days.
- **`models/`:** Mongoose schemas for `User`, `Tenant` (slug, domain, status `active`/`suspended`/`trial`, plan `starter`/`pro`/`enterprise`, and tenant settings), `Session`, `AuditLog`, `Course`, `Order`, `Notification`, and `Layout`.
- **`middleware/`:** `auth.ts` (`isAuthenticated`, `authorizeRoles`, `ROLE_PERMISSIONS`, Redis-backed session revocation checks), `catchAsyncErrors.ts`, and `error.ts`.
- **`mails/` & `utils/`:** EJS email templates (`activation-mail.ejs`, `order-confirmation.ejs`, `question-reply.ejs`) sent via Nodemailer (`sendMail.ts`), MongoDB (`db.ts`), Redis (`redis.ts`), JWT helpers (`jwt.ts`), OAuth verification (`oauth.ts`), audit logging (`auditLogger.ts`), analytics generator (`analytics.generator.ts`), and `ErrorHandler.ts`.
- **Real-Time (`socketServer.ts`):** JWT-authenticated Socket.IO server with `tenant:<tenantId>` and `admins` rooms emitting `newNotification` events.

---

### 2. `admin/` — Next.js 16 Web Portal & Admin Console

Next.js 16 App Router + NextAuth application serving both the public storefront/learning portal and the multi-tenant admin console.

- **Public Web Portal (`app/page.tsx`, `app/components/`)**
  - Landing page with live course catalog, search, multi-tenant & security showcase, dynamic FAQ accordion, light/dark theme switcher (`next-themes`), and `AuthModal` (credentials login, sign-up, OTP verification, and Google/GitHub OAuth).
  - Course browsing, details, curriculum preview, video player, and Stripe checkout (`CourseCard`, `CourseDetails`, `CourseDetailsPage`, `CourseContent`, `CourseContentList`, `CourseContentMedia`, `CoursePlayer`, `CheckOutForm`).
- **Admin & Super Admin Console (`app/admin/*`, `app/components/Admin/`)**
  - Protected by `adminProtected.tsx` and unified under `AdminShell.tsx`, `AdminSidebar.tsx`, and `DashboardHeader.tsx` (with real-time Socket.IO notifications).
  - **Dashboard (`/admin`):** `DashboardHero` and `DashboardWidgets` with platform KPIs and charts.
  - **Course Management (`/admin/courses`, `/admin/create-course`, `/admin/edit-course/[id]`):** Multi-step course builder (`CourseOptions`, `CourseInformation`, `CourseData`, `CourseContent`, `CoursePreview`), editing, and DataGrid management (`AllCourses`).
  - **Users & Team (`/admin/users`, `/admin/team`):** Learner directory and admin/team role management (`AllUsers`).
  - **Invoices (`/admin/invoices`):** Order and payment records (`AllInvoices`).
  - **Analytics (`/admin/courses-analytics`, `/admin/orders-analytics`, `/admin/users-analytics`):** Recharts visualizations (`CourseAnalytics`, `OrdersAnalytics`, `UserAnalytics`).
  - **Site Customization (`/admin/hero`, `/admin/faq`, `/admin/categories`):** Editors for Hero banner (`EditHero`), FAQs (`EditFaq`), and Course Categories (`EditCategories`).
  - **Tenants (`/admin/tenants`):** Multi-tenant governance, tenant creation/plan/status updates, and active tenant context switching (`activeTenantId`).
  - **Security & Sessions (`/admin/security`):** Active device/session monitoring, remote revocation, Connected Accounts (link/unlink OAuth), and personal auth history.
  - **Audit Logs (`/admin/audit-logs`):** Filterable security and compliance trail (by action, status, actor email) with CSV export.
- **Auth & State (`pages/api/auth/[...nextauth].ts`, `redux/features/`):** NextAuth Google & GitHub providers, RTK Query store (`apiSlice`, `authApi`, `coursesApi`, `ordersApi`, `analyticsApi`, `layoutApi`, `notificationsApi`, `userApi`, `superAdminApi`), and `authSlice`.
- **UI Primitives (`components/ui/`):** Reusable shadcn/ui components (`badge`, `button`, `card`, `dialog`, `input`, `tabs`) alongside `StyledDataGrid.tsx`.

---

### 3. `client/` — Expo React Native Mobile App

Expo SDK 58 + Expo Router mobile application for learners (`client/app/`, `client/screens/`).

- **Onboarding & Auth (`app/(routes)/`, `screens/onboarding/`, `screens/welcome/`, `screens/auth/`):**
  - Intro onboarding slider, welcome screen, login, sign-up, 6-digit account verification (`verifyAccount`), and forgot-password flow.
- **Tabbed Learner Experience (`app/(tabs)/`):**
  - **Home (`(tabs)/index.tsx`, `home.screen.tsx`):** Header, search input, promotional banner slider (`home.banner.slider.tsx`), and course feed (`all.courses.tsx`, `course.card.tsx`).
  - **Search (`(tabs)/search`, `search.screen.tsx`):** Course search and discovery.
  - **Courses (`(tabs)/courses`, `courses.screen.tsx`):** Full course catalog browsing.
  - **Profile (`(tabs)/profile`, `profile.screen.tsx`):** Learner profile summary, avatar upload via `expo-image-picker`, navigation to profile details and enrolled courses, and logout.
- **Course, Cart & Profile Routes (`app/(routes)/`, `screens/`):**
  - **Course Details (`course-details`, `course.details.screen.tsx`):** Curriculum preview, ratings, reviews, and enrollment/add-to-cart.
  - **Cart & Checkout (`cart`, `cart.screen.tsx`):** Shopping cart with Stripe React Native payment checkout.
  - **Enrolled Courses (`enrolled-courses`, `enrolled.courses.screen.tsx`):** Purchased/enrolled courses list.
  - **Course Access (`course-access`, `course.screen.tsx`):** Lesson video playback (`react-native-webview`), curriculum switching, lesson Q&A (`QuestionsCard`), and course reviews (`ReviewCard`).
  - **Profile Details (`profile-details`, `profile.details.screen.tsx`):** Learner account details view.
- **Shared Modules:** `components/` (buttons, cards, headers, loaders), `constants/` (`Colors.ts`, `constans.tsx`), `hooks/auth/useUser.tsx`, `styles/`, `types/` (`courses.d.ts`, `global.d.ts`), `utils/` (`ratings.tsx`, `uri.tsx`), and `assets/` (Lottie animations, fonts, banners, icons, images).

---

## Quick Start

Install Node 22+, then install dependencies and run each app:

```bash
cd server
npm install
npm run dev
```

```bash
cd admin
npm install
npm run dev
```

```bash
cd client
npm install
npm start
```

## Environment Files

Local secrets are stored in `.env` files and must not be committed.

- `server/.env` — MongoDB, Redis, JWT secrets, SMTP, Cloudinary, Stripe, VdoCipher, `GOOGLE_CLIENT_ID`, `ORIGIN`, `FRONTEND_URL`.
- `admin/.env` / `admin/.env.local` — `NEXT_PUBLIC_SERVER_URI`, `NEXT_PUBLIC_SOCKET_SERVER_URI`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `NEXTAUTH_SECRET`.
- `client/.env` — Expo public values such as `EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY`.

## Verification

```bash
cd server && npm run build
cd admin && npm run build
cd client && npm exec tsc -- --noEmit
```

# Admin Dashboard

Next.js dashboard for LMS administration and course browsing. It uses App Router pages, Redux Toolkit Query for API calls, Socket.IO for realtime updates, MUI for dashboard tables, Tailwind CSS for utility styling, and NextAuth for social auth.

## Commands

```bash
npm install
npm run dev
npm run build
npm start
```

Default local URL:

```text
http://localhost:3000
```

## Environment

Use `admin/.env`:

```env
NEXT_PUBLIC_SERVER_URI=http://localhost:8000/api/v1
NEXT_PUBLIC_SOCKET_SERVER_URI=http://localhost:8000
```

## Folder Map

- `app` - App Router layout, pages, providers, styles, hooks, utilities, and components.
- `app/admin` - admin dashboard route pages.
- `app/components` - reusable UI components.
- `pages/api/auth` - NextAuth route handler.
- `redux/features` - RTK Query API slices and auth state.
- `public/assests` - static images used by the dashboard.

## Admin Access

Users become admins by setting their MongoDB user document fields:

```json
{ "role": "admin", "isVerified": true }
```

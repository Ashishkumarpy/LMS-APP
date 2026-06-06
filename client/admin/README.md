# Client Admin Copy

This folder is a duplicated copy of the root `admin` Next.js dashboard. Prefer the root `admin` project for active dashboard development unless you intentionally need this nested copy.

## Commands

```bash
npm install
npm run dev
npm run build
npm start
```

## Relationship To Root Admin

The structure mirrors `admin`:

- `app` - Next.js app routes and UI.
- `redux/features` - RTK Query and auth state.
- `pages/api/auth` - NextAuth API route.
- `public/assests` - static dashboard assets.

When fixing shared dashboard behavior, check whether the same change is needed in both `admin` and `client/admin`.

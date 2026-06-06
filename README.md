# LMS App

This repository contains a full learning management system split into three main runtimes:

- `server` - Express, MongoDB, Redis, Stripe, Cloudinary, email, sockets, and analytics API.
- `admin` - Next.js web dashboard for admins and learners.
- `client` - Expo React Native mobile app.

The `client` folder also contains copied `admin` and `server` projects. Treat `admin` and `server` at the repository root as the primary projects unless you specifically need the duplicated copies.

## Quick Start

Install Node 22, then install dependencies inside each app you want to run.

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

- `server/.env` - MongoDB, Redis, JWT secrets, SMTP, Cloudinary, Stripe, VdoCipher.
- `admin/.env` - public server and socket URLs for the Next.js app.
- `client/.env` - Expo public values such as Stripe publishable key.

## Important Folders

- `server/controllers` - API request handlers.
- `server/routes` - Express endpoint definitions.
- `server/models` - Mongoose schemas.
- `server/services` - reusable database response helpers.
- `server/utils` - infrastructure helpers such as DB, Redis, JWT, email, and analytics utilities.
- `admin/app` - Next.js App Router pages, layout, and UI.
- `admin/redux/features` - RTK Query API slices and auth state.
- `client/app` - Expo Router routes.
- `client/screens` - React Native screen implementations.
- `client/components` - reusable mobile UI components.

## Verification

Useful checks after dependency or code changes:

```bash
cd server && npm run build
cd admin && npm run build
cd client && npm exec tsc -- --noEmit
```

## Notes

Generated folders such as `node_modules`, `.next`, `.expo`, and `build` are ignored. If any generated files are already tracked, remove them from the Git index with `git rm --cached`.

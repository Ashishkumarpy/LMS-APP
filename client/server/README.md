# Client Server Copy

This folder is a duplicated copy of the root `server` Express backend. Prefer the root `server` project for active API development unless you intentionally need this nested copy.

## Commands

```bash
npm install
npm run dev
npm run build
npm start
```

## Structure

- `controllers` - request handlers.
- `routes` - Express endpoint registration.
- `models` - Mongoose schemas.
- `services` - reusable database helpers.
- `middleware` - auth and error handling middleware.
- `utils` - MongoDB, Redis, JWT, email, analytics, and error utilities.
- `mails` - EJS email templates.

## Sync Note

Many files are intentionally similar to the root `server` folder. If you patch one backend copy, check whether the same change belongs in the other.

# Server Type Declarations

Custom TypeScript declarations for backend runtime types.

## Files

- `custom.d.ts` - extends `Express.Request` with an optional `user` property.

## Why This Exists

Authentication middleware attaches the current user to `req.user`. This declaration lets controllers read `req.user` without local type casting.

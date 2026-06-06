# Server Middleware

Express middleware for authentication, authorization, async error forwarding, and centralized error responses.

## Files

- `auth.ts` - validates access tokens, refreshes expired access tokens, loads user sessions from Redis, and checks roles.
- `catchAsyncErrors.ts` - wraps async controllers and forwards errors to `next`.
- `error.ts` - formats application, MongoDB, and JWT errors into JSON responses.

## Auth Flow

The client sends `access-token` and `refresh-token` headers. User sessions are cached in Redis by user ID.

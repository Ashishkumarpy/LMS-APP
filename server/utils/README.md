# Server Utilities

Shared infrastructure helpers for the backend.

## Files

- `db.ts` - connects to MongoDB using `MONGODB_URI`.
- `redis.ts` - creates the Redis client from env variables.
- `jwt.ts` - creates access/refresh cookies and response payloads.
- `sendMail.ts` - renders EJS templates and sends email through SMTP.
- `analytics.generator.ts` - generates monthly analytics data.
- `ErrorHandler.ts` - custom error class with status codes.

## Notes

Do not hardcode credentials in utility files. Use `server/.env` and keep `.env` ignored by Git.

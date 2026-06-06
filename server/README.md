# Server

Express API for the LMS app. It handles authentication, course management, orders, notifications, analytics, layout customization, sockets, file uploads, emails, and protected course access.

## Main Entry Points

- `server.ts` - loads env, configures Cloudinary, connects MongoDB, initializes Socket.IO, and starts HTTP.
- `app.ts` - configures Express middleware, routes, rate limiting, test endpoint, 404 handler, and error middleware.
- `socketServer.ts` - initializes socket events for realtime notifications or course activity.

## Required Services

- MongoDB Atlas for application data.
- Redis or Upstash Redis for sessions and caching.
- Cloudinary for image uploads.
- Stripe for payments.
- SMTP provider for account activation and order emails.
- VdoCipher for protected video OTP playback.

## Commands

```bash
npm install
npm run dev
npm run build
npm start
```

## Environment

Use `server/.env` for secrets. Required categories:

- `MONGODB_URI`
- `REDIS_HOST`, `REDIS_PORT`, `REDIS_USERNAME`, `REDIS_PASSWORD` or `REDIS_URL`
- `ACCESS_TOKEN`, `REFRESH_TOKEN`, `ACTIVATION_SECRET`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_MAIL`, `SMTP_PASSWORD`
- `CLOUD_NAME`, `CLOUD_API_KEY`, `CLOUD_SECRET_KEY`
- `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`
- `VDOCIPHER_API_SECRET`

Never commit `.env`.

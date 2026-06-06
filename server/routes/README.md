# Server Routes

Routes connect Express endpoints to controller functions and authentication middleware.

## Files

- `user.route.ts` - auth, profile, admin user management.
- `course.route.ts` - course browsing, course CRUD, content access, Q&A, reviews, video OTP.
- `order.route.ts` - order creation and Stripe payment endpoints.
- `notification.route.ts` - notification access and updates.
- `analytics.route.ts` - admin analytics endpoints.
- `layout.route.ts` - public/admin layout content endpoints.

## Route Prefix

All route files are mounted under:

```text
/api/v1
```

Example:

```text
POST /api/v1/login
GET  /api/v1/get-courses
```

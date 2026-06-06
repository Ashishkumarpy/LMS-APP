# Server Controllers

Controllers contain the main request-handling logic for API routes. They read `req`, call models/services/utilities, and return JSON responses.

## Files

- `user.controller.ts` - registration, activation, login, logout, profile updates, social auth, roles, and user deletion.
- `course.controller.ts` - course creation/editing, course content access, Q&A, reviews, deletion, and VdoCipher OTP generation.
- `order.controller.ts` - Stripe payment intent creation, order creation, mobile order flow, and invoice data.
- `notification.controller.ts` - admin notification listing and status updates.
- `analytics.controller.ts` - user, order, and course analytics aggregation.
- `layout.controller.ts` - site layout customization such as banner, FAQ, and categories.

## Pattern

Controllers use `CatchAsyncError` to forward async failures to the shared error middleware. Keep database schemas in `models`, reusable response helpers in `services`, and infrastructure code in `utils`.

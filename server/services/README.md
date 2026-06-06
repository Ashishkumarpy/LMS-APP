# Server Services

Services hold small reusable database operations that are shared by controllers.

## Files

- `user.service.ts` - get user by ID, list users, update user role.
- `course.service.ts` - create courses and list admin courses.
- `order.service.ts` - create orders and list all orders.

## Guideline

Keep service functions focused on database reads/writes and response shaping. Validation, request parsing, and external API calls should stay in controllers or utilities.

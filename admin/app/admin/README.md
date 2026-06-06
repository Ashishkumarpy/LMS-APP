# Admin Routes

App Router pages for protected admin dashboard sections.

## Route Folders

- `page.tsx` - main dashboard overview.
- `courses` - course table and management page.
- `create-course` - course creation workflow.
- `edit-course/[id]` - edit an existing course.
- `users` - all user management.
- `team` - admin/team user management.
- `invoices` - order/invoice table.
- `hero`, `faq`, `categories` - layout customization screens.
- `users-analytics`, `orders-analytics`, `courses-analytics` - analytics charts.

Most pages use `AdminProtected`, `Heading`, and `DashboardHero` to enforce access and layout consistency.

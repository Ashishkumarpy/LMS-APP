# Server Models

Mongoose models define the MongoDB document shapes for the LMS.

## Files

- `user.model.ts` - user profile, password hashing, enrolled courses, JWT helper methods.
- `course.model.ts` - course metadata, content sections, links, comments, reviews, ratings.
- `order.Model.ts` - purchase records connecting users and courses.
- `notification.Model.ts` - admin/user notification messages.
- `layout.model.ts` - customizable home page, FAQ, and category content.

## Notes

Passwords must be created through the app registration flow so the pre-save hook hashes them with bcrypt. To create an admin, register normally and update the user's `role` to `admin` in MongoDB.

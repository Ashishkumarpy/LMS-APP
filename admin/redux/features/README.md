# Admin Redux Features

Feature-oriented Redux Toolkit and RTK Query modules.

## Pattern

Each API feature injects endpoints into the shared base `apiSlice`. Components import generated hooks such as `useGetAllCoursesQuery` or mutation hooks for write operations.

## Important Files

- `store.ts` - registers reducers and middleware.
- `api/apiSlice.ts` - base URL, token headers, refresh/load-user endpoints.
- `auth/authSlice.ts` - stores current user and tokens.

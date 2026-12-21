# How signing in works

- `lib/redux/slices/authSlice.ts` signs people up and in through `/api/auth/register` and
  `/api/auth/login`, and keeps the access token and the user in the browser's local storage.
- `hooks/useAuthRedux.tsx` gives components `user`, `isAuthenticated`, `login`, `signup` and `logout`.
- `lib/api.ts` adds the token to every request. Pages that need an account send signed-out people
  to `/auth/login?returnUrl=...`.
- The backend checks the token in `backend/src/middleware/authMiddleware.js`. Passwords are stored
  as bcrypt hashes.

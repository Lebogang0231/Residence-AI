## Skip sign-in, land on dashboard

Bypass the auth gate so the app opens directly on `/dashboard` without a login step.

### Changes

1. **`src/routes/index.tsx`** — redirect `/` straight to `/dashboard` (remove the session check + `/auth` fallback).
2. **`src/routes/_authenticated/route.tsx`** — remove the `beforeLoad` redirect to `/auth`. If no Supabase user exists, fall back to a stub user object (`id: "guest"`, `email: "guest@demo"`) so the layout and downstream `Route.useRouteContext().user` calls keep working.
3. **Header sign-out button** — keep it, but when there's no real session it just navigates back to `/dashboard` (no-op).
4. Leave `/auth` route in place (still reachable by URL) so real login can be re-enabled later by reverting steps 1–2.

### Caveats

- Any page that queries Supabase with RLS (dashboard stats, complaints, messages, etc.) will return empty results because there's no authenticated user — the UI will render but lists will be blank.
- AI server functions using `requireSupabaseAuth` will 401. If you want those to work in guest mode too, say so and I'll drop the middleware or add a demo-mode branch.

Confirm and I'll implement, or tell me if you want guest mode to also disable RLS-guarded reads / AI auth.

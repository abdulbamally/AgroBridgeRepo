<!-- Copilot / AI agent instructions for Agro-Bridge Frontend -->

# Copilot Instructions — Agro-Bridge Frontend

This project is a Vite + React (TypeScript) frontend for the Agro-Bridge app. The goal of these instructions is to help an AI coding agent be productive quickly by highlighting architecture, conventions, and concrete examples from the codebase.

## Quick commands

- Install: `npm i`
- Dev server: `npm run dev` (uses `vite`)
- Build: `npm run build`

## Big-picture architecture

- Frontend: Vite + React + TypeScript. Entry is `src/main.tsx` and app routes live under `src/Router.tsx`.
- UI primitives: Tailwind + Radix components and small in-repo UI components in `src/app/components/ui/`.
- Global concerns:
  - Authentication / user context: `src/context/AuthContext.tsx` (exposes `useAuth()` with `token`, `userProfile`, `signInWithEmail`, etc.). Note: current implementation uses mocked sign-in flows and some commented Firebase code.
  - API layer: `src/lib/api.ts` exports `apiService` (singleton) and a `useApi` hook. All backend calls should go through `apiService`.

## Important files to read

- `src/context/AuthContext.tsx` — how auth state, token and `userProfile` are provided to components.
- `src/lib/api.ts` — centralized HTTP client, ApiError wrapper and `useApi` hook (pattern used pervasively).
- `src/components/dashboard/pages/Overview.tsx` — example of `useApi`, role-based UI and fallback to mock data.
- `package.json` & `README.md` — dev scripts and basic run instructions.

## Environment and integration points

- Backend base in `src/lib/api.ts` is `http://localhost:5000/api` and many endpoints use `import.meta.env.VITE_...` vars. Expected env keys (used across files):
  - `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`, etc. (used in `AuthContext.tsx`)
  - `VITE_GET_USERPROFILE_API_URL`, `VITE_GET_MYPRODUCTS_API_URL`, `VITE_GET_DASHBOARD_API_URL`, etc. (referenced in `src/lib/api.ts`).
- Firebase is initialized in `AuthContext.tsx` but the sign-in flow is currently mocked — watch for commented code when changing auth behavior.

## Patterns & conventions (project-specific)

- Centralized API: always prefer `apiService.*` methods (e.g., `apiService.getMyProducts(token)`). `apiService` returns raw JSON or throws `ApiError`.
- Data fetching hook: `useApi(apiCall, deps)` returns `{ data, loading, error, refetch }`. Components rely on `loading` to render skeletons and `error` to display alerts.
- Role-based UI: many components use `userProfile.role` (strings like `FARMER`, `CUSTOMER`, `ADMIN`) and map to different mock datasets (see `Overview.tsx`). Use `.toLowerCase()` checks in templates.
- Styling: Tailwind classes; components under `src/app/components/ui/` expose consistent primitives (Card, Button, Badge, etc.).
- Logging: code contains `console.log` statements used as lightweight debugging — you can follow these to trace runtime flows.

## Known TODOs & gotchas (discovered in code)

- `src/lib/api.ts` contains `// TODO` comments for endpoints that may be unimplemented on backend — verify backend availability before using.
- `AuthContext.tsx` has commented Firebase `onAuthStateChanged` logic and currently returns a mocked `UserProfile` in `signInWithEmail`. Any change to auth should reconcile the mock vs real Firebase token flows.
- Some API helper methods mistakenly use `get` for update/delete endpoints (see `updateProduct` / `deleteProduct`) — double-check endpoints and HTTP methods when integrating with backend.

## Examples (copyable)

- Use `useApi` to call dashboard stats (pattern from `Overview.tsx`):

```ts
const { data, loading, error, refetch } = useApi(
  () =>
    token && userProfile?.id
      ? apiService.getDashboardStats(token, userProfile.id)
      : Promise.resolve(null),
  [token, userProfile?.id]
);
```

- Access auth in components:

```ts
const { userProfile, token } = useAuth();
```

## How to change behavior safely

- Small UI or data changes: update components in `src/app/components/` and prefer existing UI primitives.
- Adding endpoints: extend `src/lib/api.ts` with a new method and use `useApi` for fetching in components.
- Auth changes: update `src/context/AuthContext.tsx`. If you switch from mock to real Firebase flows, keep the `token` and `userProfile` shape consistent.

## When to ask for human help

- Backend endpoints return unexpected shapes or 401/403 errors — ask backend owner for contract and env values.
- Major auth changes (token exchange, refresh tokens) — these affect many components.

## Where to look for more context

- `src/app/components/ui/` — UI primitives and patterns.
- `src/components/dashboard/pages/Overview.tsx` — a concrete, role-aware example combining `useAuth`, `useApi`, and UI.

---

If any section is unclear or you want additional examples (e.g., adding a new API call and component), tell me which area to expand and I will iterate.

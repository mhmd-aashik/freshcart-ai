---
name: nextjs-app-router
description: Next.js App Router conventions for FreshCart AI frontend. Use when creating or editing routes, layouts, Server Components, Client Components, route handlers, server actions, metadata, loading/error states, or middleware/proxy in the Next.js app directory.
---

# Next.js App Router

Guidance for building FreshCart AI's storefront and admin UI with the Next.js App Router.

## Project conventions

- Use the `app/` directory and file-based routing. Do not add a `pages/` directory.
- Route folders live under `src/app/` (e.g. `src/app/(storefront)/products/[slug]/page.tsx`).
- Group routes by audience with route groups: `(storefront)` for customers and `(admin)` for staff.
- Keep shared, non-route code in `src/components/`, `src/lib/`, `src/hooks/`, `src/stores/`, and `src/types/`.
- Use the `@/` import alias for `src/`.

## Server-first rendering

- Components are Server Components by default. Add `"use client"` only when the component needs state, effects, event handlers, browser APIs, or client-only libraries.
- Push `"use client"` boundaries as far down the tree as possible. Fetch data in Server Components and pass serializable props to Client Components.
- Never import server-only code (secrets, database clients, server SDKs) into a Client Component. Use the `server-only` package where appropriate.
- Keep secrets in server-only env vars. Only `NEXT_PUBLIC_*` variables may reach the browser, and they must never contain credentials.

## Data fetching and mutations

- Fetch on the server for initial page data; use the backend REST API as the single source of truth. Do not query the database directly from the frontend.
- Define API base URLs via environment variables (e.g. `API_BASE_URL` server-side, `NEXT_PUBLIC_API_URL` only if a browser call is unavoidable).
- Prefer Server Actions (`"use server"`) for form mutations that originate in the Next.js app, or route through TanStack Query mutations per the `tanstack-query` skill. Follow the API contract defined by the backend.
- Route Handlers live in `app/**/route.ts` and are used for webhooks, proxying, or non-UI endpoints. Validate all inputs with Zod and return consistent JSON errors.

## Async request APIs

Current Next.js versions expose request-time APIs asynchronously. Always await them:

```tsx
export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  // ...
}
```

- `await params`, `await searchParams`, `await cookies()`, `await headers()`.
- Access `cookies()`/`headers()` only inside Server Components, Server Actions, or Route Handlers.

## Route-level UX files

Provide the right file for each route segment as needed:

| File | Purpose |
| --- | --- |
| `layout.tsx` | Shared layout; must render `children` |
| `page.tsx` | Route UI |
| `loading.tsx` | Instant loading UI via Suspense |
| `error.tsx` | Error boundary — must be a Client Component |
| `not-found.tsx` | 404 UI; call `notFound()` for missing resources |
| `route.ts` | Route Handler (HTTP methods) |

- Export `metadata` or `generateMetadata` for every page. Do not hardcode page titles in layouts when a page can own them.
- Use `next/link` for navigation and `next/image` for images.
- Use `redirect()` / `notFound()` from `next/navigation` in Server Components and Server Actions.

## Boundaries and checks

- Client Components must not use Node-only APIs; Server Components must not use browser APIs.
- Keep route files thin: compose feature components, keep data access in `src/lib/api/*` or feature modules.
- Before adding middleware, check the installed Next.js version (the middleware/proxy file convention has changed across versions) and confirm with the project owner.
- Verify changes with typecheck, lint, and a production build when available; report any commands that cannot run yet.

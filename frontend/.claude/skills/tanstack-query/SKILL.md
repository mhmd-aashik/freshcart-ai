---
name: tanstack-query
description: TanStack Query conventions for FreshCart AI frontend. Use when fetching or mutating server data in Client Components, configuring QueryClient, defining query keys, handling caching, pagination, optimistic updates, or SSR hydration.
---

# TanStack Query

TanStack Query owns **server state** in FreshCart AI (products, cart contents, orders, profile). Global client state is handled separately with Zustand — do not store fetched server data in Zustand.

## Setup conventions

- Create the `QueryClient` in a dedicated client provider component (e.g. `src/components/providers/query-provider.tsx`) with `"use client"`.
- Set safe defaults instead of per-query overrides:
  - `staleTime`: default 30–60s for catalog data; longer for rarely changing data.
  - `gcTime`: sensible default (e.g. 5 minutes minimum).
  - `retry`: limit retries (e.g. 1–2) and never retry 4xx errors.
  - `refetchOnWindowFocus`: enable only where freshness matters (e.g. cart/order status).
- Show TanStack Query Devtools only in development.
- Use `QueryClientProvider` at the root of the segment that needs client fetching — do not wrap every component.

## Query keys

- Centralize keys in a key factory per feature (e.g. `src/features/products/queries.ts`). Keys are hierarchical arrays:

```ts
export const productKeys = {
  all: ['products'] as const,
  lists: () => [...productKeys.all, 'list'] as const,
  list: (filters: ProductFilters) => [...productKeys.lists(), filters] as const,
  detail: (slug: string) => [...productKeys.all, 'detail', slug] as const,
};
```

- Include every variable that affects the response (filters, pagination cursor, sort order) in the key.
- Never use ad-hoc inline arrays scattered across components.

## Queries and mutations

- Use `queryOptions()` to share query definitions between `useQuery`, `useSuspenseQuery`, prefetching, and `ensureQueryData`.
- Prefer `useQuery` with explicit loading/error states for most UI; use `useSuspenseQuery` only with a `<Suspense>` boundary and an error boundary.
- Mutations use `useMutation`; on success, invalidate affected keys (`invalidateQueries`) or update the cache precisely with `setQueryData`.
- Optimistic updates (e.g. cart quantity): cancel in-flight queries, snapshot previous data, apply optimistic state, roll back on error, and reconcile with the server response in `onSettled`.
- Use the shared API client (fetch wrapper) inside `queryFn`/`mutationFn` — no raw `fetch` calls inside components. Throw typed errors that carry status codes.
- Respect the backend API contract; do not invent fields or query parameters.

## Pull-based pagination and infinite lists

- Catalog/product lists use cursor-based pagination when the backend supports it; use `useInfiniteQuery` with `initialPageParam` and `getNextPageParam` from the API response.
- Keep filters in the URL (search params) so list state is shareable and restorable.

## Next.js SSR integration

- When server-rendered pages need prefetched data, create a new `QueryClient` per request (never a module-level singleton), prefetch with `prefetchQuery`/`queryClient.fetchQuery`, dehydrate, and hydrate on the client with `<HydrationBoundary>`.
- Alternatively, fetch server data in Server Components and pass it as initial props; do not duplicate the same request in both places.
- Mark components that use query hooks with `"use client"`.

## Error and loading UX

- Always handle loading, empty, and error states — not just the happy path.
- Provide retry buttons for recoverable failures; surface API error messages in user-friendly language.
- For grocery-critical actions (checkout, payments), never use optimistic UI without server confirmation.

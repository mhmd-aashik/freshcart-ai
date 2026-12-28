---
name: zustand
description: Zustand conventions for FreshCart AI frontend. Use when managing client-side global state such as cart UI, filters, preferences, or modals with Zustand stores, including persistence and selector patterns.
---

# Zustand

Zustand manages **client-only state** in FreshCart AI: UI state, user preferences, and ephemeral flows. Server data belongs in TanStack Query; do not mirror API data into Zustand.

## When to use Zustand

Use it for:

- Cart drawer open/closed state, selected delivery slot, or UI preferences.
- Client-side draft state that spans routes (e.g. multi-step checkout selections before submission).
- Filters or view state that cannot live in the URL.
- Theme/display preferences.

Do not use it for data fetched from the API — use TanStack Query and derive UI state from query results.

## Store structure

- One store per domain, located in `src/stores/<domain>.store.ts` (e.g. `cart.store.ts`, `ui.store.ts`).
- Use the TypeScript pattern with the curried `create`:

```ts
import { create } from 'zustand';

type CartUiState = {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
};

export const useCartUiStore = create<CartUiState>()((set) => ({
  isOpen: false,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
  toggle: () => set((state) => ({ isOpen: !state.isOpen })),
}));
```

- Keep actions inside the store; components call actions instead of calling `set` directly.
- Use `persist` middleware only for data that should survive reloads (e.g. non-sensitive preferences), with an explicit `name` and `partialize` to persist only the needed fields. Never persist tokens, PII, or payment data in `localStorage`.
- Use `devtools` middleware in development only.
- Keep stores small and independent. If a store grows past a single responsibility, split it.
- Avoid storing derived state; compute it with selectors.

## Selectors and re-renders

- Always select the minimal slice a component needs: `const isOpen = useCartUiStore((s) => s.isOpen);`.
- When selecting an object or array, use `useShallow` from `zustand/react/shallow` to avoid re-rendering on every state change.
- Never destructure the whole store (`const { a, b } = useStore()`), which subscribes to every change.
- Use actions directly via `useCartUiStore.getState().action()` in event handlers or non-React code when no reactive subscription is needed.

## Cross-store and side effects

- Do not make stores call each other's setters during render.
- Keep async work (API calls) in TanStack Query mutations or service functions; update Zustand from the mutation callbacks.
- For SSR/Next.js, access storage-backed state intentionally — persisted stores can cause hydration mismatches. Read persisted values after mount or keep persisted UI state behind a client boundary.
- Reset per-user stores (e.g. cart draft) on logout.

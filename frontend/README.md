# FreshCart AI — Frontend

Customer storefront and admin dashboard for FreshCart AI, a smart grocery shopping platform.

## Stack

- Next.js (App Router), React, TypeScript (strict)
- Tailwind CSS v4 (CSS-first tokens), shadcn/ui + Radix primitives
- TanStack Query (server state), Zustand (client state), Zod (validation)
- Vitest + React Testing Library (unit/component), Vitest Coverage
- Manual browser verification for complete user journeys

## Commands

Run all commands from `frontend/` with Bun:

```bash
bun install          # install dependencies
bun dev              # start the development server at http://localhost:3000
bun run build        # production build
bun run lint         # ESLint
bun run typecheck    # generate Next.js route types and run tsc --noEmit
bun run format       # format with Prettier
bun run format:check # check formatting without writing
bun run test         # run Vitest unit/component tests
bun run test:watch   # run Vitest in watch mode
bun run test:cov     # run Vitest with coverage
```

## Directory layout

```text
src/
  app/              # routes, layouts, route handlers, server actions
  components/
    ui/             # shadcn/ui primitives
    shared/         # shared app components
  features/         # feature modules (components, queries, hooks)
  hooks/            # reusable client hooks
  lib/              # utilities and API client
  services/         # service modules
  stores/           # client-only Zustand stores
  types/            # shared TypeScript types
  config/           # shared configuration
docs/design/        # design specs and tokens
```

## Environment

Copy `.env.example` to `.env.local` and adjust values as needed. Only `NEXT_PUBLIC_*`
variables are exposed to the browser; never put secrets in them.

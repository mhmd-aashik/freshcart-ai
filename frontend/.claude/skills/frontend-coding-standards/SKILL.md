---
name: frontend-coding-standards
description: FreshCart AI frontend coding standards. Use when writing or reviewing TypeScript/React code in the frontend, organizing files, naming modules, handling errors, validating input, or checking formatting and quality gates.
---

# Frontend Coding Standards

These standards apply to all code in `frontend/`. They complement the user's global coding standards and the stack-specific skills.

## TypeScript

- Enable `strict` TypeScript. Never use `any`; use `unknown` and narrow it, or define a proper type.
- Prefer `type` for data shapes and unions; use `interface` for extensible object contracts when needed. Be consistent within a file.
- Export explicit return types for exported functions where inference is not obvious.
- Model API responses and form inputs with shared types in `src/types/`; validate untrusted input (forms, URL params, API payloads) with Zod schemas.
- Avoid non-null assertions (`!`) and type casts (`as`); if unavoidable, add a comment explaining why.
- Use `import type` for type-only imports.
- Use `satisfies` for config objects and lookup maps that must match a type.

## React and component conventions

- Use function components with explicit props types; no `React.FC`.
- Keep components focused: split when a component handles more than one concern or grows past ~150 lines.
- Name components and their files consistently: `ComponentName.tsx` in `src/components/<feature>/`; shadcn primitives remain kebab-case in `src/components/ui/`.
- Hooks live in `src/hooks/` and are named `useThing`; custom hooks must start with `use`.
- Never define components inside other components (causes remounts).
- Use stable keys from data IDs — never array indexes for reorderable or dynamic lists.
- Respect server/client boundaries: `"use client"` only at interactive leaves.
- Handle loading, empty, error, and success states explicitly for every data view.
- Prefer composition over boolean prop explosion; refer to the reusable `vercel-composition-patterns` skill.

## Naming conventions

| Kind | Convention | Example |
| --- | --- | --- |
| Files (components) | PascalCase | `ProductCard.tsx` |
| Files (utils, hooks, stores, lib) | kebab-case.ts | `format-price.ts`, `cart.store.ts` |
| shadcn primitives | kebab-case.tsx | `components/ui/button.tsx` |
| Components / types | PascalCase | `ProductCard`, `CartItem` |
| Functions / variables / hooks | camelCase / `use` prefix | `formatCurrency`, `useCart` |
| True constants | UPPER_SNAKE_CASE | `MAX_CART_ITEMS` |
| Next.js route files | framework names | `page.tsx`, `layout.tsx`, `route.ts` |
| Env vars | UPPER_SNAKE_CASE | `NEXT_PUBLIC_API_URL` |
| Test files | matching subject | `ProductCard.test.tsx`, `auth.test.ts` |

## Imports and formatting

- Group imports: external packages → internal aliases (`@/...`) → relative imports → type-only imports last; no interleaving with statements.
- Follow the project's Prettier and ESLint configuration when it exists. Do not change formatter config without asking; note it if none is configured.
- Remove unused imports and variables.
- No `console.log` left in committed code; use a scoped logger or remove before completion.

## Errors and validation

- Never render raw server stack traces or internal codes. Show a human-readable message with a retry path.
- Validate all user input client-side for UX and treat server validation as authoritative.
- Centralize API calls in `src/lib/api/` with a typed fetch wrapper (base URL from env, JSON parsing, typed error with status).
- Never expose secrets or server env vars through `NEXT_PUBLIC_*`.

## Security and privacy

- No `dangerouslySetInnerHTML` with untrusted content.
- Sanitize/validate any AI-generated content before rendering; never render model output as HTML.
- Do not store auth tokens, PII, or payment details in `localStorage`/`sessionStorage`; follow the backend's cookie-based auth contract.
- Keep external links with `rel="noopener noreferrer"`.

## Definition of done

- Typecheck passes (`bun run typecheck` or equivalent in `package.json`).
- Lint and formatting checks pass on touched files.
- Relevant Vitest unit/component tests updated and passing; complete user journeys are manually verified in a browser or reported as not runnable yet.
- Loading, empty, error, and responsive states verified.
- Accessibility basics verified: semantic elements, labels, focus states, keyboard path, contrast.
- Files created/modified are reported.

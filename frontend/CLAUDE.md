# FreshCart AI — Frontend Engineering Instructions

This file governs work in `frontend/`. When Claude Code is launched from `frontend/`, this file and `frontend/.claude/` (agents and skills) are loaded automatically. The user's global coding standards (`~/.claude/CLAUDE.md`) also apply.

## Technology stack

- **Framework:** Next.js (App Router), React, TypeScript (strict)
- **Styling:** Tailwind CSS v4 (CSS-first tokens), shadcn/ui + Radix primitives
- **Server state:** TanStack Query
- **Client state:** Zustand
- **Validation:** Zod
- **Testing:** Vitest + React Testing Library (unit/component tests), Vitest Coverage, Supertest for backend API integration tests; manual browser verification for complete user journeys
- **Runtime / package manager:** Bun
- Nothing is scaffolded or installed yet — do not scaffold, install dependencies, or write application code unless a phase explicitly approves it.

## Agents (in `.claude/agents/`)

| Agent | Responsibility | Permitted scope |
| --- | --- | --- |
| `ui-ux-designer` | Visual language, design tokens, user flows, component anatomy/states, responsive and accessibility specs | `frontend/docs/design/`, theme tokens in `src/app/globals.css`, visual customization of `src/components/ui/` |
| `frontend-engineer` | Implements Next.js routes, components, data fetching, state, forms against API contracts | `frontend/src/**`, colocated tests, approved configs |
| `frontend-qa-engineer` | Vitest + React Testing Library component/unit tests, coverage, manual browser verification, accessibility and responsive review, bug reports | `frontend/src/**/*.test.ts(x)`, `frontend/tests/**`, `vitest.config.mts`, `vitest.setup.ts`, test fixtures/setup |

Delegate to the matching agent for its specialty. Agents work only within their listed scope; anything outside requires approval.

## Skills

Project skills (`.claude/skills/`):

- `nextjs-app-router` — App Router structure, Server/Client Components, async request APIs, route files
- `tailwind-css-v4` — CSS-first config, `@theme` tokens, responsive authoring
- `shadcn-ui` — component ownership, CLI additions, variants, accessibility
- `tanstack-query` — query keys, caching, mutations, optimistic updates, SSR hydration
- `zustand` — client-only stores, selectors, persistence safety
- `frontend-testing` — Vitest + React Testing Library conventions, coverage, mocking, manual browser verification
- `frontend-coding-standards` — TypeScript/React conventions, naming, errors, DoD

Reusable user-level skills (already installed globally, do not duplicate):

- `vercel-react-best-practices` — React/Next.js performance and best practices
- `vercel-composition-patterns` — composable component APIs
- `vercel-react-view-transitions` — page/shared-element transitions
- `ui-ux-pro-max` — design intelligence: palettes, typography, UX and accessibility guidelines, responsive layout
- `frontend-design` — distinctive visual direction
- `web-design-guidelines` — interface/accessibility review checklist
- `writing-guidelines` — docs/prose review

## Coding conventions

- Follow the user's global standards and `frontend-coding-standards`.
- TypeScript `strict`; no `any` (use `unknown` + narrowing); `import type` for type-only imports.
- Export explicit types for props, API payloads, and shared shapes in `src/types/`; validate untrusted input with Zod.
- Server Components by default; `"use client"` only at interactive leaves. Never import server-only code into Client Components.
- All API calls go through `src/lib/api/` using the backend REST contract; no direct database access, no direct AI-provider calls, no secrets in the browser.
- Handle loading, empty, error, and success states explicitly.
- Style with Tailwind tokens and `cn()`; no raw hex colors or ad-hoc palettes.
- No `console.log` in committed code; remove unused imports/variables.
- Prettier/ESLint are not configured yet. Follow global standards and the existing file style; do not add or change formatter/linter config without approval.

## Naming conventions

- Components: `PascalCase.tsx` in `src/components/<feature>/`; shadcn primitives stay kebab-case in `src/components/ui/`.
- Utils/hooks/stores/lib: `kebab-case.ts`; hooks start with `use`.
- Functions/variables: `camelCase`; true constants: `UPPER_SNAKE_CASE`.
- Types/components: `PascalCase`; Next.js route files use framework names (`page.tsx`, `layout.tsx`, `route.ts`, `loading.tsx`, `error.tsx`).
- Route groups: `(storefront)`, `(admin)`; env vars: `NEXT_PUBLIC_*` only for non-secret values.
- Tests: `*.test.ts` / `*.test.tsx` (Vitest unit/component tests, colocated in `src/`).

## Architectural boundaries

- `src/app/` — routing, layouts, page composition, route handlers, server actions.
- `src/components/ui/` — shared shadcn primitives (design-owned); `src/components/<feature>/` — feature components.
- `src/lib/api/` — typed API client; `src/features/` or feature folders may hold domain-specific queries/components.
- `src/stores/` — client-only Zustand state; server data stays in TanStack Query.
- `src/hooks/` — reusable client hooks; `src/types/`, `src/config/` — shared types/config.
- `docs/design/` — design specs from `ui-ux-designer`.
- Do not edit `backend/`, root files, or global configuration. Do not create Docker files.

## Testing requirements

- New or changed behavior needs Vitest tests: component/unit tests with React Testing Library for logic, forms, hooks, and interactive leaves; mock network/Next.js boundaries at the edge.
- Use accessible role/label queries and user-event interactions; avoid implementation-detail selectors and arbitrary timers.
- Use Vitest Coverage (`bun run test:cov`) for coverage reporting; keep meaningful coverage on auth, forms, validation, and shared logic.
- Complete user journeys that depend on real browser behavior (cookies, CORS, redirects, hydration, responsive layouts, dark/light themes, keyboard/focus appearance) are verified manually in a browser and documented in `docs/testing.md`.
- Run the relevant test commands from `package.json` before declaring completion; report failures and tests not run honestly. Never skip or weaken tests without approval.

## Security requirements

- Never hardcode credentials, tokens, or secrets. Only `NEXT_PUBLIC_*` env vars reach the browser and must be non-sensitive.
- Do not store auth tokens, PII, or payment data in `localStorage`/`sessionStorage`; follow the backend's cookie-based auth contract.
- No `dangerouslySetInnerHTML` with untrusted content; AI-generated content is untrusted — never render it as HTML.
- Validate all input with Zod; rely on server validation as authoritative. Surface errors safely without stack traces.
- External links use `rel="noopener noreferrer"`. Keep error messages free of internal details.

## Definition of done

- Scope respected: only approved files/modules changed; unrelated files untouched.
- Typecheck, lint/format (when available), and production build succeed — or unavailable checks are reported.
- Relevant Vitest unit/component tests and coverage pass (or non-runnable ones are reported); complete browser journeys are manually verified where applicable.
- Loading, empty, error, responsive, keyboard, and accessibility states verified for new UI.
- API integration matches the agreed contract; no invented fields.
- Files created/modified and verification results reported; work stops for approval.

## Module integration rules

- Define and agree the API contract (endpoint, request/response schema, errors, auth) before integrating; never guess fields.
- Consume the backend REST API as the single source of truth; do not query PostgreSQL directly or duplicate backend rules.
- `ui-ux-designer` hands design specs/tokens to `frontend-engineer`; `frontend-engineer` implements; `frontend-qa-engineer` verifies. Cross-role changes require coordination and stay within each agent's scope.
- `frontend-engineer` owns `src/`; `frontend-qa-engineer` owns tests; shared primitives in `src/components/ui/` change only with design awareness.
- If a needed contract, token, or dependency does not exist, stop and ask rather than inventing it.

## Mandatory development workflow

All agents must follow these rules:

1. Inspect existing files before proposing changes.
2. Work only within the explicitly approved module.
3. Do not modify unrelated files.
4. Do not implement future modules.
5. Define API contracts before cross-module integration.
6. Preserve existing working functionality.
7. Never hardcode credentials or secrets.
8. Avoid unnecessary dependencies and overengineering.
9. Verify each implementation before declaring completion.
10. Report all created and modified files.
11. Stop and wait for approval before starting another phase.

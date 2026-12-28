---
name: shadcn-ui
description: shadcn/ui conventions for FreshCart AI frontend. Use when adding, customizing, composing, or reviewing shadcn/ui components, using the shadcn CLI or registry, editing components/ui, or working with Radix primitives and variants.
---

# shadcn/ui

shadcn/ui components are owned source code copied into the repository, not an installed dependency. Customize them deliberately and keep them accessible.

## Where components live

- Generated primitives live in `src/components/ui/` (e.g. `button.tsx`, `dialog.tsx`, `sheet.tsx`).
- Composed, product-specific components live in `src/components/<feature>/` and import from `@/components/ui`.
- The `cn` helper lives in `src/lib/utils.ts` (`clsx` + `tailwind-merge`).
- Project configuration lives in `components.json`. Do not hand-edit it unless the project owner approves.

## Adding components

- Use the CLI with the configured registry: `bunx --bun shadcn@latest add <component>`.
- Prefer adding an existing shadcn component over building a bespoke equivalent (dialogs, sheets, dropdowns, forms, toasts, tables, command palette).
- Do not install a separate UI library (MUI, Chakra, Ant, etc.) for a problem shadcn/ui already solves.
- Read the generated file after adding it and confirm it matches Tailwind v4 tokens and the project's theme before using it.
- Never copy registry components into `components/ui` manually; update through the CLI or by editing the owned file with a clear reason.

## Customizing safely

- Style variants belong in the component's `cva` definition (`class-variance-authority`) with typed `variant` and `size` props.
- Keep the variant API small and semantic (`default`, `secondary`, `destructive`, `outline`, `ghost`, `link`).
- Apply project tokens (`bg-primary`, `text-muted-foreground`, `ring-ring`) — no raw colors.
- When modifying a shared primitive, check every usage site for regressions.
- Keep the `data-slot` attributes and Radix props intact; they are used for styling and testing.

## Accessibility and composition

- shadcn primitives built on Radix already handle focus management, ARIA roles, and keyboard navigation. Do not remove or override those behaviors.
- Every form field must have a visible `<Label>` or `aria-label` and an associated error message; use `aria-invalid` and `aria-describedby`.
- Use `asChild` (Radix `Slot`) to compose triggers with links or custom buttons rather than nesting interactive elements.
- Provide visible focus states and keyboard escape paths for overlays.
- If a component renders a portal (dialog, popover, dropdown), confirm stacking and scroll-lock behavior at mobile sizes.
- Forms: follow the project's chosen form approach (e.g. `react-hook-form` + `zod`) and keep validation messages next to their fields; do not introduce a new form library without approval.

## Testing hooks

- Prefer accessible queries (`getByRole`, `getByLabelText`) in tests. Do not rely on class names or generated ids.
- `data-slot` attributes are stable selectors when a role query is impractical.

---
name: tailwind-css-v4
description: Tailwind CSS v4 conventions for FreshCart AI frontend. Use when styling components, editing CSS, defining design tokens or themes, configuring Tailwind, or making responsive and dark-mode changes.
---

# Tailwind CSS v4

Guidance for styling FreshCart AI with Tailwind CSS v4. v4 is CSS-first: most configuration lives in CSS, not `tailwind.config.js`.

## Core setup conventions

- Tailwind is imported in the global stylesheet: `@import "tailwindcss";`.
- Design tokens are declared with `@theme` in CSS (e.g. `--color-brand-500`, `--font-display`, `--radius-card`, `--spacing-*`). Use tokens instead of arbitrary one-off values.
- Content detection is automatic; if classes are generated dynamically in files outside the default scan, add `@source "../path"`.
- Do not create a `tailwind.config.js` unless a plugin or integration explicitly requires it. Configure via CSS first.
- Use the project's build tooling (PostCSS plugin `@tailwindcss/postcss` for Next.js); do not install a different Tailwind integration without approval.

## Theme tokens (shadcn/ui compatible)

shadcn/ui expects semantic tokens wired through `@theme inline` and CSS variables on `:root` / `.dark`. Keep that structure intact when customizing:

```css
@import "tailwindcss";
@import "tw-animate-css";

@custom-variant dark (&:where(.dark, .dark *));

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
}

:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --primary: oklch(0.55 0.16 145);
  --primary-foreground: oklch(0.985 0 0);
}

.dark {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
}
```

- Define brand and semantic colors in `oklch` for consistent lightness.
- Never hardcode raw hex values inside components; use tokens (`bg-primary`, `text-foreground`, `border-border`).
- FreshCart's visual identity is owned by the `ui-ux-designer`; consume its tokens rather than inventing new palettes.

## Authoring rules

- Order utilities consistently: layout → box model → typography → color → borders/effects → state variants → responsive variants.
- Mobile-first: write base styles for small screens, layer `sm: md: lg: xl:` upward.
- Prefer semantic HTML and minimal wrappers; avoid `absolute` positioning for layout.
- Use `gap-*` for spacing between flex/grid children rather than margins.
- Extract repeated class groups into components (React components or `@utility`/`@layer components`) instead of duplicating long strings.
- Use `cn()` (clsx + tailwind-merge) for conditional classes; never build class names by string concatenation that hides them from detection.
- Group state and responsive variants: `hover:`, `focus-visible:`, `disabled:`, `aria-[...]:`, `data-[state=open]:`, `dark:`, `md:`.
- Do not use `@apply` for large component styles; reserve it for small, genuinely reused utilities.
- Custom animations go in `@theme` (`--animate-*`) with `@keyframes`; keep motion subtle and respect `prefers-reduced-motion`.

## Responsive and accessibility baseline

- Use fluid sizing (`min()`, `clamp()`, `w-full max-w-*`, grid auto-fit) where appropriate.
- Ensure visible `focus-visible` styles, sufficient color contrast (WCAG AA), and no color-only state indicators.
- Test layouts at mobile (375px), tablet (768px), and desktop (1280px+) breakpoints.
- Verify all interactive elements meet a 44x44px touch target on touch layouts.

# FreshCart AI Design System

The FreshCart AI design system is fresh, modern, minimal and professional. It is
implemented with Tailwind CSS v4 CSS-first tokens, shadcn/ui primitives, Geist
typography and accessible semantic color pairings.

- Token source of truth: `src/app/globals.css`
- Theme wiring: `src/components/providers/theme-provider.tsx` (next-themes)
- Primitives: `src/components/ui/`
- Shared presentation components: `src/components/shared/`
- Development-only preview: `/design-system` (unavailable in production)

## Color tokens

All colors are semantic CSS variables exposed to Tailwind through `@theme inline`
(`bg-primary`, `text-muted-foreground`, `border-border`, etc.). Never hardcode
raw colors inside reusable components.

| Token                            | Light              | Dark               | Typical use                  |
| -------------------------------- | ------------------ | ------------------ | ---------------------------- |
| `--background`                   | `#F8FAF9`          | `#0B1410`          | Page background              |
| `--foreground`                   | `#17251B`          | `#ECFDF3`          | Primary text                 |
| `--card` (surface)               | `#FFFFFF`          | `#111C16`          | Cards, panels, inputs        |
| `--card-foreground`              | `#17251B`          | `#ECFDF3`          | Text on cards                |
| `--popover`                      | `#FFFFFF`          | `#132019`          | Floating surfaces            |
| `--primary`                      | `#15803D`          | `#22C55E`          | Brand actions, focus         |
| `--primary-hover`                | `#166534`          | `#4ADE80`          | Primary hover state          |
| `--primary-foreground`           | `#FFFFFF`          | `#052E16`          | Text on primary              |
| `--secondary`                    | `#DCFCE7`          | `#1B3225`          | Soft brand surfaces          |
| `--secondary-foreground`         | `#14532D`          | `#DCFCE7`          | Text on secondary            |
| `--muted`                        | `#F6FAF7`          | `#16241C`          | Subtle surface, skeletons    |
| `--muted-foreground`             | `#64748B`          | `#94A3B8`          | Supporting text              |
| `--accent`                       | `#F59E0B`          | `#FBBF24`          | Accent fill or indicator     |
| `--accent-foreground`            | `#17251B`          | `#17251B`          | Text on accent fill          |
| `--accent-background`            | `#FFFBEB`          | `#2A2112`          | Soft accent/hover surface    |
| `--accent-background-foreground` | `#92400E`          | `#FDE68A`          | Text on soft accent          |
| `--destructive`                  | `#DC2626`          | `#F87171`          | Errors and destructive UI    |
| `--destructive-foreground`       | `#FFFFFF`          | `#450A0A`          | Text on destructive          |
| `--success`                      | `#15803D`          | `#4ADE80`          | Success states               |
| `--success-foreground`           | `#FFFFFF`          | `#052E16`          | Text on success              |
| `--warning`                      | `#D97706`          | `#FBBF24`          | Warning states               |
| `--warning-foreground`           | `#17251B`          | `#451A03`          | Text on warning              |
| `--information`                  | `#2563EB`          | `#60A5FA`          | Information states           |
| `--information-foreground`       | `#FFFFFF`          | `#172554`          | Text on information          |
| `--border`                       | `#DCE7E0`          | `#2A4434`          | Decorative borders, dividers |
| `--input`                        | `#7B9385`          | `#7F9F8B`          | Form control borders         |
| `--ring`                         | `#15803D`          | `#22C55E`          | Focus rings                  |
| `--overlay`                      | `rgb(0 0 0 / 0.5)` | `rgb(0 0 0 / 0.7)` | Modal/sheet scrim            |

Chart tokens (`--chart-1` … `--chart-5`) and sidebar tokens mirror the same
palette.

### Contrast rules

- Primary, destructive, success, information, warning, secondary, accent and
  soft accent tokens pair with their matching `*-foreground` token.
- Hover states use dedicated hover tokens (`--primary-hover`,
  `--destructive-hover`, `--success-hover`, `--warning-hover`,
  `--information-hover`, `--accent-hover`) instead of alpha blends so text
  contrast is preserved.
- Do not use `--accent` as body text on light surfaces; use it as a fill with
  `text-accent-foreground` or use `bg-accent-background` for soft highlights.
- Do not pair `text-muted-foreground` with `bg-secondary` (4.33:1 in light —
  below AA). Use `text-secondary-foreground` on secondary surfaces.
- `--muted-foreground` sits near the AA threshold on light surfaces; avoid
  opacity modifiers on small muted text.
- Focus rings use the solid ring token (3px) for strong non-text contrast;
  menu and select items add an inset 2px ring for keyboard focus.

## Typography

Primary font: **Geist** (`font-sans` / `font-display`). Code and metadata:
**Geist Mono** (`font-mono`). Headings are fluid via `clamp()`.

| Utility        | Role                       |
| -------------- | -------------------------- |
| `text-display` | Marketing/hero displays    |
| `text-h1`      | Page title                 |
| `text-h2`      | Section title              |
| `text-h3`      | Subsection title           |
| `text-h4`      | Card or block title        |
| `text-body-lg` | Lead paragraphs            |
| `text-body`    | Default body copy          |
| `text-body-sm` | Supporting copy            |
| `text-label`   | Field and interface labels |
| `text-caption` | Captions and metadata      |

## Spacing, radii, elevation and layout

- **Spacing:** 4px base unit (`--spacing: 0.25rem`); use Tailwind spacing
  utilities (`gap-4`, `p-6`, etc.).
- **Radii:** `--radius: 0.75rem`; `rounded-sm` 8px, `rounded-md` 10px,
  `rounded-lg` 12px, `rounded-xl` 16px, `rounded-2xl` 20px.
- **Elevation:** `shadow-xs`, `shadow-sm`, `shadow-md`, `shadow-lg`,
  `shadow-elevated` — subtle, green-tinted shadows.
- **Breakpoints:** `sm` 640px, `md` 768px, `lg` 1024px, `xl` 1280px, `2xl`
  1536px.
- **Containers:** `max-w-content` = 1440px; `max-w-narrow` = 768px. Use the
  `Container` component for centered content with responsive gutters
  (`px-4 sm:px-6 lg:px-8`).
- **Motion:** respect `prefers-reduced-motion`; global styles cut animations
  and transitions when reduced motion is requested. On coarse pointers,
  interactive controls expand to a 44px minimum target.

## Theme support

`ThemeProvider` wraps the app with next-themes (`attribute="class"`,
`defaultTheme="system"`, `enableSystem`, `storageKey="freshcart-theme"`). The
selected theme is stored in `localStorage`; `suppressHydrationWarning` on the
root `<html>` prevents hydration mismatches. `ThemeToggle` only renders the
theme-dependent icon after mount.

## Components

### Primitives (`src/components/ui/`)

Added from shadcn/ui: Button, Input, Label, Card, Badge, Skeleton, Separator,
Dialog, Sheet, DropdownMenu, Select, Checkbox, Tooltip.

- **Button variants:** `default`, `secondary`, `outline`, `ghost`,
  `destructive`, `link`; sizes `xs`, `sm`, `default`, `lg`, `icon`,
  `icon-xs`, `icon-sm`, `icon-lg`.
- **Badge variants:** `default`, `secondary`, `accent`, `outline`, `ghost`,
  `destructive`, `success`, `warning`, `information`, `link`.
- Interaction states include hover, keyboard focus-visible ring (solid 3px),
  disabled opacity, pressed feedback and `aria-invalid` styling.
- Overlay surfaces use elevated cards, a semantic scrim and accessible close
  buttons. Radix primitives retain focus trapping, roving focus and Escape
  dismissal.

### Shared presentation components (`src/components/shared/`)

- `Container` — responsive centered content with `content`, `narrow` or `full`
  width.
- `SectionHeading` — eyebrow, title, description, optional actions; levels
  1–4 with semantic typography.
- `Logo` — leaf mark and FreshCart AI wordmark in three sizes.
- `ThemeToggle` — accessible light/dark toggle.
- `EmptyState` — icon, title, description and optional action.
- `LoadingState` — live status region with reduced-motion-safe spinner.
- `ErrorState` — alert region with optional recovery action.

## Accessibility checklist

- Semantic headings and landmarks; one `h1` per page.
- Every form control has a `<Label>` or `aria-label`; errors use
  `aria-invalid` and `aria-describedby`.
- Focus-visible rings are always visible and keyboard focus is not removed.
- Dialogs and sheets have titles and descriptions; tooltips work on focus.
- Text and UI tokens meet WCAG AA contrast in light and dark themes.
- Layouts should be verified at 375px, 768px and 1280px+.
- Loading states announce with `role="status"`; errors use `role="alert"`.

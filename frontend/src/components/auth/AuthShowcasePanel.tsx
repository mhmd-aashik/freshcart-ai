import {
  Check,
  Leaf,
  ShoppingBasket,
  Sparkles,
  Sprout,
  Truck,
} from "lucide-react";

const BASKET_ITEMS = [
  "Organic spinach",
  "Almond milk",
  "Sourdough loaf",
  "Seasonal fruit",
] as const;

const HIGHLIGHTS = [
  {
    icon: Sparkles,
    title: "Smarter lists",
    description:
      "Turn meal ideas and pantry staples into a ready-to-shop basket.",
  },
  {
    icon: Leaf,
    title: "Fresh every day",
    description: "Seasonal produce and everyday essentials picked with care.",
  },
  {
    icon: Truck,
    title: "Delivered with care",
    description: "Flexible delivery windows that fit your week.",
  },
] as const;

export function AuthShowcasePanel() {
  return (
    <aside
      aria-label="FreshCart AI highlights"
      className="relative hidden overflow-hidden bg-primary text-primary-foreground lg:flex lg:flex-col lg:justify-between lg:gap-8 lg:p-8 xl:gap-10 xl:p-12 2xl:p-16 dark:bg-secondary dark:text-secondary-foreground"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-foreground/10 blur-2xl dark:bg-secondary-foreground/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-20 size-96 rounded-full bg-accent/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 -right-16 size-56 -translate-y-1/2 rounded-full border-[20px] border-foreground/10 dark:border-secondary-foreground/10"
      />
      <Leaf
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -bottom-8 size-52 text-foreground/10 dark:text-secondary-foreground/10"
      />

      <div className="relative max-w-md">
        <p className="inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-caption font-semibold tracking-[0.12em] text-accent-foreground uppercase">
          <Sparkles aria-hidden="true" className="size-3.5" />
          Smarter grocery shopping
        </p>
        <p className="mt-6 text-h1 font-semibold xl:text-display">
          Good food, thoughtfully planned.
        </p>
        <p className="mt-4 text-body-lg">
          Fresh essentials, smarter lists, and a little help from AI — so every
          trip to the kitchen feels effortless.
        </p>
      </div>

      <div className="relative">
        <div className="relative mx-auto w-full max-w-sm">
          <div className="rounded-2xl border border-primary-foreground/20 bg-foreground/15 p-4 shadow-elevated xl:p-5 dark:border-secondary-foreground/15 dark:bg-secondary-foreground/10">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                  <ShoppingBasket aria-hidden="true" className="size-5" />
                </span>
                <div>
                  <p className="text-label font-semibold">
                    This week&apos;s basket
                  </p>
                  <p className="text-caption">Curated by FreshCart AI</p>
                </div>
              </div>
              <span className="shrink-0 rounded-full border border-primary-foreground/30 px-2.5 py-1 text-caption font-medium dark:border-secondary-foreground/25">
                {BASKET_ITEMS.length} items
              </span>
            </div>

            <ul className="mt-4 space-y-2.5 xl:mt-5 xl:space-y-3">
              {BASKET_ITEMS.map((item) => (
                <li key={item} className="flex items-center gap-3 text-body-sm">
                  <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                    <Check aria-hidden="true" className="size-3" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="absolute -top-10 -right-4 hidden items-center gap-2.5 rounded-2xl border border-border bg-card p-3 text-card-foreground shadow-elevated xl:flex">
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
              <Leaf aria-hidden="true" className="size-4" />
            </span>
            <div>
              <p className="text-caption font-semibold">Picked today</p>
              <p className="text-caption text-muted-foreground">
                Peak-season fresh
              </p>
            </div>
          </div>

          <div className="absolute -bottom-10 -left-4 hidden items-center gap-2.5 rounded-2xl border border-border bg-card p-3 text-card-foreground shadow-elevated xl:flex">
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-background text-accent-background-foreground">
              <Sprout aria-hidden="true" className="size-4" />
            </span>
            <div>
              <p className="text-caption font-semibold">Smart restock</p>
              <p className="text-caption text-muted-foreground">
                Never forget the basics
              </p>
            </div>
          </div>
        </div>
      </div>

      <ul className="relative grid gap-3">
        {HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
          <li key={title} className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-foreground/10 dark:bg-secondary-foreground/10"
            >
              <Icon className="size-4" />
            </span>
            <div>
              <p className="text-label font-semibold">{title}</p>
              <p className="text-body-sm">{description}</p>
            </div>
          </li>
        ))}
      </ul>
    </aside>
  );
}

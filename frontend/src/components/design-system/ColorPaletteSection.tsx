import { SectionHeading } from "@/components/shared/SectionHeading";
import { cn } from "@/lib/utils";

const COLOR_TOKENS = [
  { name: "Background", variable: "--background", swatch: "bg-background" },
  { name: "Foreground", variable: "--foreground", swatch: "bg-foreground" },
  { name: "Card / Surface", variable: "--card", swatch: "bg-card" },
  { name: "Primary", variable: "--primary", swatch: "bg-primary" },
  {
    name: "Primary hover",
    variable: "--primary-hover",
    swatch: "bg-primary-hover",
  },
  { name: "Secondary", variable: "--secondary", swatch: "bg-secondary" },
  { name: "Accent", variable: "--accent", swatch: "bg-accent" },
  {
    name: "Accent background",
    variable: "--accent-background",
    swatch: "bg-accent-background",
  },
  { name: "Muted", variable: "--muted", swatch: "bg-muted" },
  {
    name: "Muted foreground",
    variable: "--muted-foreground",
    swatch: "bg-muted-foreground",
  },
  { name: "Border", variable: "--border", swatch: "bg-border" },
  { name: "Input", variable: "--input", swatch: "bg-input" },
  { name: "Ring", variable: "--ring", swatch: "bg-ring" },
  {
    name: "Destructive",
    variable: "--destructive",
    swatch: "bg-destructive",
  },
  { name: "Success", variable: "--success", swatch: "bg-success" },
  { name: "Warning", variable: "--warning", swatch: "bg-warning" },
  {
    name: "Information",
    variable: "--information",
    swatch: "bg-information",
  },
] as const;

export function ColorPaletteSection() {
  return (
    <section id="colors" aria-labelledby="colors-title" className="space-y-6">
      <SectionHeading
        id="colors-title"
        eyebrow="Tokens"
        title="Color palette"
        description="Semantic tokens drive every surface and state. Values adapt automatically between light and dark themes, and text pairings are tuned for WCAG AA contrast."
      />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {COLOR_TOKENS.map((token) => (
          <div
            key={token.variable}
            className="min-w-0 overflow-hidden rounded-xl border border-border bg-card shadow-xs"
          >
            <div
              aria-hidden="true"
              className={cn(
                "h-20 w-full ring-1 ring-inset ring-foreground/10",
                token.swatch,
              )}
            />
            <div className="min-w-0 space-y-0.5 p-3">
              <p className="text-label">{token.name}</p>
              <p className="font-mono text-caption break-all text-muted-foreground">
                {token.variable}
              </p>
            </div>
          </div>
        ))}
      </div>
      <p className="text-body-sm text-muted-foreground">
        Use accent as a fill or indicator with{" "}
        <code className="font-mono text-caption">text-accent-foreground</code>{" "}
        rather than as body text on light surfaces. Soft highlights use{" "}
        <code className="font-mono text-caption">bg-accent-background</code>.
      </p>
    </section>
  );
}

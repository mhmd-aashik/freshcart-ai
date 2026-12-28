import { SectionHeading } from "@/components/shared/SectionHeading";
import { cn } from "@/lib/utils";

const RADII_SAMPLES = [
  { label: "rounded-sm", className: "rounded-sm" },
  { label: "rounded-md", className: "rounded-md" },
  { label: "rounded-lg", className: "rounded-lg" },
  { label: "rounded-xl", className: "rounded-xl" },
  { label: "rounded-2xl", className: "rounded-2xl" },
] as const;

const SHADOW_SAMPLES = [
  { label: "shadow-xs", className: "shadow-xs" },
  { label: "shadow-sm", className: "shadow-sm" },
  { label: "shadow-md", className: "shadow-md" },
  { label: "shadow-lg", className: "shadow-lg" },
  { label: "shadow-elevated", className: "shadow-elevated" },
] as const;

const SPACING_SAMPLES = [
  { label: "1 · 4px", className: "w-1" },
  { label: "2 · 8px", className: "w-2" },
  { label: "3 · 12px", className: "w-3" },
  { label: "4 · 16px", className: "w-4" },
  { label: "6 · 24px", className: "w-6" },
  { label: "8 · 32px", className: "w-8" },
] as const;

export function FoundationsSection() {
  return (
    <section
      id="foundations"
      aria-labelledby="foundations-title"
      className="space-y-6"
    >
      <SectionHeading
        id="foundations-title"
        eyebrow="Structure"
        title="Spacing, radii and elevation"
        description="A 4px spacing grid, soft radii and restrained shadows keep surfaces calm, hierarchical and consistent."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <h3 className="text-h4">Spacing scale</h3>
          <div className="flex flex-wrap items-end gap-5">
            {SPACING_SAMPLES.map((sample) => (
              <div key={sample.label} className="space-y-2">
                <div
                  aria-hidden="true"
                  className={cn(
                    "h-2 rounded-full bg-primary",
                    sample.className,
                  )}
                />
                <p className="text-caption text-muted-foreground">
                  {sample.label}
                </p>
              </div>
            ))}
          </div>
          <p className="text-body-sm text-muted-foreground">
            Base unit is 0.25rem (4px). Use Tailwind spacing utilities such as{" "}
            <code className="font-mono text-caption">gap-4</code> and{" "}
            <code className="font-mono text-caption">p-6</code>.
          </p>
        </div>

        <div className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <h3 className="text-h4">Containers and breakpoints</h3>
          <div className="flex flex-wrap gap-2">
            {[
              "sm · 640px",
              "md · 768px",
              "lg · 1024px",
              "xl · 1280px",
              "2xl · 1536px",
            ].map((breakpoint) => (
              <span
                key={breakpoint}
                className="rounded-full bg-muted px-2.5 py-1 text-caption text-muted-foreground"
              >
                {breakpoint}
              </span>
            ))}
          </div>
          <p className="text-body-sm text-muted-foreground">
            Content is centered inside{" "}
            <code className="font-mono text-caption">max-w-content</code>{" "}
            (1440px) with responsive gutters. A{" "}
            <code className="font-mono text-caption">max-w-narrow</code> (768px)
            option is available for focused content.
          </p>
        </div>

        <div className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <h3 className="text-h4">Radii</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {RADII_SAMPLES.map((sample) => (
              <div key={sample.label} className="space-y-2">
                <div
                  aria-hidden="true"
                  className={cn(
                    "h-12 border border-primary/30 bg-secondary",
                    sample.className,
                  )}
                />
                <p className="font-mono text-caption text-muted-foreground">
                  {sample.label}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <h3 className="text-h4">Elevation</h3>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            {SHADOW_SAMPLES.map((sample) => (
              <div key={sample.label} className="space-y-2">
                <div
                  aria-hidden="true"
                  className={cn(
                    "h-12 rounded-lg border border-border bg-background",
                    sample.className,
                  )}
                />
                <p className="font-mono text-caption text-muted-foreground">
                  {sample.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

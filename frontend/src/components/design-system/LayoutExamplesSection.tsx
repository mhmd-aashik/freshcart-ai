import { SectionHeading } from "@/components/shared/SectionHeading";
import { cn } from "@/lib/utils";

const LAYOUT_EXAMPLES = [
  {
    title: "Base",
    note: "1 column · mobile-first",
    className: "bg-secondary text-secondary-foreground",
  },
  {
    title: "sm",
    note: "2 columns · ≥ 640px",
    className: "bg-accent-background text-accent-background-foreground",
  },
  {
    title: "lg",
    note: "3 columns · ≥ 1024px",
    className: "bg-muted text-foreground",
  },
] as const;

export function LayoutExamplesSection() {
  return (
    <section id="layout" aria-labelledby="layout-title" className="space-y-6">
      <SectionHeading
        id="layout-title"
        eyebrow="Layout"
        title="Responsive layout examples"
        description="Content is centered inside a 1440px maximum container. Breakpoints: sm 640px, md 768px, lg 1024px, xl 1280px and 2xl 1536px."
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {LAYOUT_EXAMPLES.map((example) => (
          <div
            key={example.title}
            className={cn(
              "flex min-h-28 flex-col justify-between rounded-xl border border-border p-5",
              example.className,
            )}
          >
            <p className="text-label">{example.title}</p>
            <p className="text-caption">{example.note}</p>
          </div>
        ))}
      </div>
      <p className="text-body-sm text-muted-foreground">
        Resize the viewport: these tiles reflow from one column on mobile, to
        two at <code className="font-mono text-caption">sm</code>, to three at{" "}
        <code className="font-mono text-caption">lg</code>.
      </p>
    </section>
  );
}

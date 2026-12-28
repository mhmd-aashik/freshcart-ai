import { SectionHeading } from "@/components/shared/SectionHeading";

const TYPOGRAPHY_SAMPLES = [
  {
    label: "Display",
    token: "text-display",
    className: "text-display",
    sample: "Fresh, every day.",
  },
  {
    label: "Heading 1",
    token: "text-h1",
    className: "text-h1",
    sample: "A cleaner way to shop",
  },
  {
    label: "Heading 2",
    token: "text-h2",
    className: "text-h2",
    sample: "Thoughtful foundations",
  },
  {
    label: "Heading 3",
    token: "text-h3",
    className: "text-h3",
    sample: "Built for clarity",
  },
  {
    label: "Heading 4",
    token: "text-h4",
    className: "text-h4",
    sample: "Small details, done well",
  },
  {
    label: "Body large",
    token: "text-body-lg",
    className: "text-body-lg",
    sample:
      "A calm, readable type scale that stays comfortable across every viewport.",
  },
  {
    label: "Body",
    token: "text-body",
    className: "text-body",
    sample:
      "Body text uses Geist with generous line height for effortless scanning.",
  },
  {
    label: "Body small",
    token: "text-body-sm",
    className: "text-body-sm text-muted-foreground",
    sample:
      "Supporting copy, helper text and descriptions use the small body size.",
  },
  {
    label: "Label",
    token: "text-label",
    className: "text-label",
    sample: "Field labels and compact interface labels",
  },
  {
    label: "Caption",
    token: "text-caption",
    className: "text-caption text-muted-foreground",
    sample: "Captions, metadata and micro-copy",
  },
  {
    label: "Mono",
    token: "font-mono",
    className: "font-mono text-body-sm",
    sample: "freshcart-ai / api / v1.0.0",
  },
] as const;

export function TypographySection() {
  return (
    <section
      id="typography"
      aria-labelledby="typography-title"
      className="space-y-6"
    >
      <SectionHeading
        id="typography-title"
        eyebrow="Type"
        title="Typography"
        description="Geist is the primary typeface, with fluid headings that scale smoothly from mobile to desktop and Geist Mono for code and metadata."
      />
      <div className="divide-y divide-border rounded-xl border border-border bg-card px-5 shadow-xs sm:px-6">
        {TYPOGRAPHY_SAMPLES.map((item) => (
          <div
            key={item.token}
            className="flex flex-col gap-2 py-5 sm:flex-row sm:items-baseline sm:gap-6"
          >
            <div className="shrink-0 sm:w-40">
              <p className="text-label">{item.label}</p>
              <p className="font-mono text-caption text-muted-foreground">
                {item.token}
              </p>
            </div>
            <p className={item.className}>{item.sample}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

import { SectionHeading } from "@/components/shared/SectionHeading";
import { Badge, badgeVariants } from "@/components/ui/badge";
import type { VariantProps } from "class-variance-authority";

type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>["variant"]>;

const BADGE_VARIANTS: { label: string; variant: BadgeVariant }[] = [
  { label: "Primary", variant: "default" },
  { label: "Secondary", variant: "secondary" },
  { label: "Accent", variant: "accent" },
  { label: "Outline", variant: "outline" },
  { label: "Ghost", variant: "ghost" },
  { label: "Destructive", variant: "destructive" },
  { label: "Success", variant: "success" },
  { label: "Warning", variant: "warning" },
  { label: "Information", variant: "information" },
  { label: "Link", variant: "link" },
];

export function BadgeSection() {
  return (
    <section id="badges" aria-labelledby="badges-title" className="space-y-6">
      <SectionHeading
        id="badges-title"
        eyebrow="Components"
        title="Badges"
        description="Status and label badges use the same semantic tokens as the rest of the system, including success, warning and information states."
      />
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-5 shadow-xs sm:p-6">
        {BADGE_VARIANTS.map((item) => (
          <Badge key={item.variant} variant={item.variant}>
            {item.label}
          </Badge>
        ))}
      </div>
    </section>
  );
}

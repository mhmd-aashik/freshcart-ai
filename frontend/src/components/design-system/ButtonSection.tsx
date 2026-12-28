import { LoaderCircle, Plus } from "lucide-react";

import { SectionHeading } from "@/components/shared/SectionHeading";
import { Button } from "@/components/ui/button";

export function ButtonSection() {
  return (
    <section id="buttons" aria-labelledby="buttons-title" className="space-y-6">
      <SectionHeading
        id="buttons-title"
        eyebrow="Components"
        title="Button variants"
        description="Semantic variants share one focus ring, consistent disabled treatment and keyboard-visible states."
      />
      <div className="space-y-6 rounded-xl border border-border bg-card p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button">Primary</Button>
          <Button type="button" variant="secondary">
            Secondary
          </Button>
          <Button type="button" variant="outline">
            Outline
          </Button>
          <Button type="button" variant="ghost">
            Ghost
          </Button>
          <Button type="button" variant="destructive">
            Destructive
          </Button>
          <Button type="button" variant="link">
            Link
          </Button>
          <Button type="button" disabled>
            Disabled
          </Button>
          <Button type="button" disabled aria-busy="true">
            <LoaderCircle
              aria-hidden="true"
              className="animate-spin motion-reduce:animate-none"
            />
            Loading
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" size="sm">
            Small
          </Button>
          <Button type="button" size="default">
            Default
          </Button>
          <Button type="button" size="lg">
            Large
          </Button>
          <Button type="button" size="icon" aria-label="Icon button">
            <Plus aria-hidden="true" />
          </Button>
        </div>
      </div>
    </section>
  );
}

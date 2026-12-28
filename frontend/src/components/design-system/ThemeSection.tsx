import { Moon, Sun } from "lucide-react";

import { SectionHeading } from "@/components/shared/SectionHeading";
import { ThemeToggle } from "@/components/shared/ThemeToggle";

export function ThemeSection() {
  return (
    <section id="theming" aria-labelledby="theming-title" className="space-y-6">
      <SectionHeading
        id="theming-title"
        eyebrow="Theming"
        title="Theme switching"
        description="The interface follows the system preference by default and remembers a manual selection. Theme changes are applied before paint to avoid hydration mismatches."
      />
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1.5">
          <p className="text-label">Theme preference</p>
          <p className="text-body-sm text-muted-foreground">
            Toggle between light and dark. The choice persists across reloads
            with next-themes.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-2 text-caption text-muted-foreground">
            <Sun aria-hidden="true" className="size-4" />
            Light
          </span>
          <ThemeToggle />
          <span className="flex items-center gap-2 text-caption text-muted-foreground">
            <Moon aria-hidden="true" className="size-4" />
            Dark
          </span>
        </div>
      </div>
    </section>
  );
}

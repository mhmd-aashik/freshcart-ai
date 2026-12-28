import { CirclePause, CircleCheck, Layers3 } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { CategorySummary } from "@/types/categories";
import type { LucideIcon } from "lucide-react";

export type CategorySummaryCardsProps = {
  summary: CategorySummary;
};

type SummaryItem = {
  label: string;
  value: number;
  icon: LucideIcon;
  iconClassName: string;
};

export function CategorySummaryCards({ summary }: CategorySummaryCardsProps) {
  const items: SummaryItem[] = [
    {
      label: "Total categories",
      value: summary.total,
      icon: Layers3,
      iconClassName: "bg-accent-background text-accent-background-foreground",
    },
    {
      label: "Active",
      value: summary.active,
      icon: CircleCheck,
      iconClassName: "bg-success/10 text-success",
    },
    {
      label: "Inactive",
      value: summary.inactive,
      icon: CirclePause,
      iconClassName: "bg-muted text-muted-foreground",
    },
  ];

  return (
    <section aria-label="Category summary">
      <div className="grid gap-4 sm:grid-cols-3">
        {items.map((item) => {
          const Icon = item.icon;

          return (
            <Card key={item.label} className="gap-0 py-0">
              <CardContent className="flex items-center justify-between gap-4 p-5">
                <div className="space-y-1">
                  <p className="text-label text-muted-foreground">
                    {item.label}
                  </p>
                  <p className="text-h2 font-semibold tracking-tight tabular-nums">
                    {item.value}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className={cn(
                    "inline-flex size-11 shrink-0 items-center justify-center rounded-lg",
                    item.iconClassName,
                  )}
                >
                  <Icon className="size-5" />
                </span>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

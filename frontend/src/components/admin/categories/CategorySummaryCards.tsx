import { CirclePause, CircleCheck, Layers3 } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

export type CategorySummaryCardsProps = {
  total: number | null;
  active: number | null;
  inactive: number | null;
  totalLabel?: string;
};

type SummaryItem = {
  label: string;
  value: number | null;
  icon: LucideIcon;
  iconClassName: string;
};

export function CategorySummaryCards({
  total,
  active,
  inactive,
  totalLabel = "Total categories",
}: CategorySummaryCardsProps) {
  const items: SummaryItem[] = [
    {
      label: totalLabel,
      value: total,
      icon: Layers3,
      iconClassName: "bg-accent-background text-accent-background-foreground",
    },
    {
      label: "Active",
      value: active,
      icon: CircleCheck,
      iconClassName: "bg-success/10 text-success",
    },
    {
      label: "Inactive",
      value: inactive,
      icon: CirclePause,
      iconClassName: "bg-muted text-muted-foreground",
    },
  ];

  const hasUnavailableStatistics = active === null || inactive === null;

  return (
    <section aria-label="Category summary" className="space-y-2">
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
                    {item.value === null ? (
                      <span aria-label="Not available">—</span>
                    ) : (
                      item.value
                    )}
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
      {hasUnavailableStatistics ? (
        <p className="text-caption text-muted-foreground">
          Active and inactive totals aren&apos;t available from the current API.
        </p>
      ) : null}
    </section>
  );
}

import { SectionHeading } from "@/components/shared/SectionHeading";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingState } from "@/components/shared/LoadingState";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function FeedbackStatesSection() {
  return (
    <section id="states" aria-labelledby="states-title" className="space-y-8">
      <SectionHeading
        id="states-title"
        eyebrow="Feedback"
        title="Loading, empty and error states"
        description="Skeletons mirror final layout, loading indicators announce status, and empty and error states give users a clear next step."
      />

      <div className="space-y-4">
        <h3 className="text-h4">Loading skeletons</h3>
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="space-y-3">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-4 w-3/4" />
            </CardHeader>
            <CardContent className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-2/3" />
            </CardContent>
            <CardFooter className="gap-3">
              <Skeleton className="h-9 w-24 rounded-md" />
              <Skeleton className="h-9 w-24 rounded-md" />
            </CardFooter>
          </Card>

          <div className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-xs sm:p-6">
            {[0, 1, 2].map((row) => (
              <div key={row} className="flex items-center gap-3">
                <Skeleton className="size-10 shrink-0 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>

          <LoadingState
            label="Loading content"
            description="Please wait a moment."
          />
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-h4">Empty and error states</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <EmptyState
            title="Nothing here yet"
            description="When content is available, it will appear here."
            action={
              <Button type="button" variant="outline">
                Get started
              </Button>
            }
          />
          <ErrorState
            title="Something went wrong"
            description="We couldn't complete your request. Please try again."
            action={
              <Button type="button" variant="outline">
                Try again
              </Button>
            }
          />
        </div>
      </div>
    </section>
  );
}

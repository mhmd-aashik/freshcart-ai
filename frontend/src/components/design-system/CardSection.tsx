import { SectionHeading } from "@/components/shared/SectionHeading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export function CardSection() {
  return (
    <section id="cards" aria-labelledby="cards-title" className="space-y-6">
      <SectionHeading
        id="cards-title"
        eyebrow="Components"
        title="Cards"
        description="Surfaces use a subtle border, soft radius and restrained elevation. Headers, content and footers compose freely."
      />
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Card title</CardTitle>
            <CardDescription>
              A short supporting description that sets context for the card.
            </CardDescription>
            <CardAction>
              <Badge variant="success">Ready</Badge>
            </CardAction>
          </CardHeader>
          <CardContent>
            <p className="text-body-sm text-muted-foreground">
              Cards group related information and actions into one clear
              surface.
            </p>
          </CardContent>
          <CardFooter className="gap-3">
            <Button type="button" size="sm">
              Primary action
            </Button>
            <Button type="button" size="sm" variant="outline">
              Secondary
            </Button>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Card with sections</CardTitle>
            <CardDescription>
              Compose headers, dividers and content for denser layouts.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <span className="text-body-sm">First row</span>
              <Badge variant="secondary">Label</Badge>
            </div>
            <Separator />
            <div className="flex items-center justify-between gap-4">
              <span className="text-body-sm">Second row</span>
              <Badge variant="outline">Label</Badge>
            </div>
            <Separator />
            <div className="flex items-center justify-between gap-4">
              <span className="text-body-sm">Third row</span>
              <Badge variant="accent">Accent</Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

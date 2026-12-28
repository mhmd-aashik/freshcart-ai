import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/shared/Container";
import { Logo } from "@/components/shared/Logo";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { ThemeToggle } from "@/components/shared/ThemeToggle";

import { BadgeSection } from "./BadgeSection";
import { ButtonSection } from "./ButtonSection";
import { CardSection } from "./CardSection";
import { ColorPaletteSection } from "./ColorPaletteSection";
import { FeedbackStatesSection } from "./FeedbackStatesSection";
import { FoundationsSection } from "./FoundationsSection";
import {
  FormShowcase,
  MenuShowcase,
  OverlayShowcase,
} from "./InteractiveShowcase";
import { LayoutExamplesSection } from "./LayoutExamplesSection";
import { ThemeSection } from "./ThemeSection";
import { TypographySection } from "./TypographySection";

export function DesignSystemShowcase() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur">
        <Container className="flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Logo size="md" />
            <Badge variant="outline" className="hidden sm:inline-flex">
              Design system
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="hidden md:inline-flex">
              Dev preview
            </Badge>
            <ThemeToggle />
          </div>
        </Container>
      </header>

      <main className="flex-1 py-10 sm:py-14">
        <Container className="space-y-16 sm:space-y-20">
          <SectionHeading
            level={1}
            eyebrow="Foundation"
            title="FreshCart AI design system"
            description="A fresh, modern and accessible foundation: semantic tokens, fluid Geist typography, shared primitives and consistent states for every interface in the platform."
            actions={
              <Badge variant="secondary">Phase 05 · Development only</Badge>
            }
          />

          <ColorPaletteSection />
          <TypographySection />
          <FoundationsSection />
          <ButtonSection />
          <BadgeSection />

          <section
            id="forms"
            aria-labelledby="forms-title"
            className="space-y-6"
          >
            <SectionHeading
              id="forms-title"
              eyebrow="Components"
              title="Form inputs"
              description="Inputs, selects and checkboxes use visible labels, clear focus rings and explicit error messaging."
            />
            <FormShowcase />
          </section>

          <section
            id="overlays"
            aria-labelledby="overlays-title"
            className="space-y-6"
          >
            <SectionHeading
              id="overlays-title"
              eyebrow="Components"
              title="Dialogs and sheets"
              description="Overlay surfaces keep focus management, keyboard escape paths and accessible titles intact."
            />
            <OverlayShowcase />
          </section>

          <section
            id="menus"
            aria-labelledby="menus-title"
            className="space-y-6"
          >
            <SectionHeading
              id="menus-title"
              eyebrow="Components"
              title="Dropdown menus and tooltips"
              description="Menus are fully keyboard navigable and tooltips reveal additional context on hover or focus."
            />
            <MenuShowcase />
          </section>

          <CardSection />
          <FeedbackStatesSection />
          <ThemeSection />
          <LayoutExamplesSection />
        </Container>
      </main>

      <footer className="border-t border-border py-6">
        <Container className="flex flex-col gap-1 text-caption text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            FreshCart AI design system · Geist type family · Tailwind CSS v4
          </p>
          <p>Preview available in development only</p>
        </Container>
      </footer>
    </div>
  );
}

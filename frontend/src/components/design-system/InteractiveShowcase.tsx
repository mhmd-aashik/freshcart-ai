"use client";

import { useState } from "react";
import { Info, MoreHorizontal, Settings, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function FormShowcase() {
  const [notifications, setNotifications] = useState(true);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="space-y-5 rounded-xl border border-border bg-card p-5 shadow-xs sm:p-6">
        <div className="space-y-2">
          <Label htmlFor="demo-email">Email address</Label>
          <Input
            id="demo-email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            aria-describedby="demo-email-help"
          />
          <p
            id="demo-email-help"
            className="text-caption text-muted-foreground"
          >
            Used for account notifications only.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="demo-username">Username</Label>
          <Input
            id="demo-username"
            defaultValue="freshcart"
            aria-invalid="true"
            aria-describedby="demo-username-error"
          />
          <p
            id="demo-username-error"
            role="alert"
            className="text-caption text-destructive"
          >
            This username is already taken.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="demo-disabled">Disabled input</Label>
          <Input id="demo-disabled" placeholder="Unavailable" disabled />
        </div>
      </div>

      <div className="space-y-6 rounded-xl border border-border bg-card p-5 shadow-xs sm:p-6">
        <div className="space-y-2">
          <Label htmlFor="demo-select">Select an option</Label>
          <Select>
            <SelectTrigger id="demo-select" className="w-full">
              <SelectValue placeholder="Choose a value" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="option-one">Option one</SelectItem>
              <SelectItem value="option-two">Option two</SelectItem>
              <SelectItem value="option-three">Option three</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-start gap-3">
          <Checkbox
            id="demo-checkbox"
            checked={notifications}
            onCheckedChange={(checked) => setNotifications(checked === true)}
          />
          <div className="grid gap-1.5">
            <Label htmlFor="demo-checkbox">Enable notifications</Label>
            <p className="text-body-sm text-muted-foreground">
              Receive updates about account activity.
            </p>
          </div>
        </div>

        <p className="text-caption text-muted-foreground">
          Every field has an associated label. Error text is connected with{" "}
          <code className="font-mono">aria-describedby</code> and{" "}
          <code className="font-mono">aria-invalid</code>.
        </p>
      </div>
    </div>
  );
}

export function OverlayShowcase() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="flex flex-col items-start gap-4 rounded-xl border border-border bg-card p-5 shadow-xs sm:p-6">
        <div className="space-y-1">
          <h3 className="text-h4">Dialog</h3>
          <p className="text-body-sm text-muted-foreground">
            Modal surface with focus trapping and escape-to-close.
          </p>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button type="button" variant="outline">
              Open dialog
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirm action</DialogTitle>
              <DialogDescription>
                A generic dialog with an accessible title and description.
              </DialogDescription>
            </DialogHeader>
            <p className="text-body-sm text-muted-foreground">
              Dialog content supports any composition and keeps focus inside
              until it closes.
            </p>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </DialogClose>
              <DialogClose asChild>
                <Button type="button">Confirm</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-col items-start gap-4 rounded-xl border border-border bg-card p-5 shadow-xs sm:p-6">
        <div className="space-y-1">
          <h3 className="text-h4">Sheet</h3>
          <p className="text-body-sm text-muted-foreground">
            A side panel for secondary flows on every viewport size.
          </p>
        </div>
        <Sheet>
          <SheetTrigger asChild>
            <Button type="button" variant="outline">
              Open sheet
            </Button>
          </SheetTrigger>
          <SheetContent side="right">
            <SheetHeader>
              <SheetTitle>Sheet title</SheetTitle>
              <SheetDescription>
                Focus moves into the panel and returns to the trigger on close.
              </SheetDescription>
            </SheetHeader>
            <div className="space-y-3 px-4 text-body-sm text-muted-foreground">
              <p>Use sheets for secondary flows and side panels.</p>
              <p>Escape closes the panel and the overlay dismisses it.</p>
            </div>
            <SheetFooter>
              <SheetClose asChild>
                <Button type="button">Close</Button>
              </SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>
    </div>
  );
}

export function MenuShowcase() {
  const [showArchived, setShowArchived] = useState(false);

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="flex flex-col items-start gap-4 rounded-xl border border-border bg-card p-5 shadow-xs sm:p-6">
        <div className="space-y-1">
          <h3 className="text-h4">Dropdown menu</h3>
          <p className="text-body-sm text-muted-foreground">
            Keyboard-navigable actions menu with checkbox and destructive items.
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="outline">
              <MoreHorizontal aria-hidden="true" />
              Actions
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-48">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuItem>
              <Settings aria-hidden="true" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuCheckboxItem
              checked={showArchived}
              onCheckedChange={(checked) => setShowArchived(checked === true)}
            >
              Show archived
            </DropdownMenuCheckboxItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive">
              <Trash2 aria-hidden="true" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex flex-col items-start gap-4 rounded-xl border border-border bg-card p-5 shadow-xs sm:p-6">
        <div className="space-y-1">
          <h3 className="text-h4">Tooltip</h3>
          <p className="text-body-sm text-muted-foreground">
            Extra context revealed on hover or keyboard focus, dismissed with
            Escape.
          </p>
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="More information"
            >
              <Info aria-hidden="true" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Helpful contextual information</TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
}

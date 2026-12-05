import * as TabsPrimitive from "@radix-ui/react-tabs";
import { forwardRef } from "react";
import { cn } from "../../lib/cn";

export const Tabs = TabsPrimitive.Root;

export const TabsList = forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    className={cn(
      "inline-flex min-h-10 items-center justify-center rounded-[var(--ui-radius-control,var(--radius-md,var(--ui-legacy-radius-control,0.375rem)))] bg-[var(--ui-surface-muted)] p-1 text-[var(--ui-text-muted)]",
      className
    )}
    ref={ref}
    {...props}
  />
));

TabsList.displayName = TabsPrimitive.List.displayName;

export const TabsTrigger = forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    className={cn(
      "inline-flex min-h-[var(--ui-size-control,calc(var(--spacing,0.25rem)*8))] items-center justify-center rounded-[var(--ui-radius-control-compact,var(--radius-sm,var(--ui-legacy-radius-control-compact,0.25rem)))] px-[var(--ui-space-control-x,calc(var(--spacing,0.25rem)*3))] py-1 text-sm font-medium transition-all duration-[var(--ui-motion-control,var(--default-transition-duration,var(--ui-legacy-motion-control,150ms)))] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ui-ring)] disabled:pointer-events-none disabled:opacity-50 data-[state=active]:bg-[var(--ui-surface-panel)] data-[state=active]:text-[var(--ui-text-strong)] ui-elevation-surface data-[state=active]:shadow-[shadow:var(--ui-shadow-surface,var(--ui-legacy-shadow-surface-local,var(--shadow-sm,var(--ui-legacy-shadow-surface))))]",
      className
    )}
    ref={ref}
    {...props}
  />
));

TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

export const TabsContent = forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    className={cn(
      "mt-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ui-ring)]",
      className
    )}
    ref={ref}
    {...props}
  />
));

TabsContent.displayName = TabsPrimitive.Content.displayName;

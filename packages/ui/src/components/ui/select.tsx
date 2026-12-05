import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { forwardRef } from "react";
import { usePortalHost, type PortalHost } from "uiux-base-app-kit";
import { cn } from "../../lib/cn";
import { withFocusFallback } from "../../lib/focus-fallback";

export const Select = SelectPrimitive.Root;
export const SelectGroup = SelectPrimitive.Group;
export const SelectValue = SelectPrimitive.Value;

export const SelectTrigger = forwardRef<
  React.ElementRef<typeof SelectPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>
>(({ children, className, ...props }, ref) => (
  <SelectPrimitive.Trigger
    className={cn(
      "flex h-[var(--ui-size-control,calc(var(--spacing,0.25rem)*11))] w-full items-center justify-between gap-[var(--ui-space-control-gap,calc(var(--spacing,0.25rem)*2))] rounded-[var(--ui-radius-control,var(--radius-md,var(--ui-legacy-radius-control,0.375rem)))] border border-[color:var(--ui-border-control,var(--ui-border-strong))] bg-[var(--ui-surface-panel)] px-[var(--ui-space-control-x,calc(var(--spacing,0.25rem)*3))] py-[var(--ui-space-control-y,calc(var(--spacing,0.25rem)*2))] text-sm text-[var(--ui-text-strong)] ui-elevation-surface shadow-[shadow:var(--ui-shadow-surface,var(--ui-legacy-shadow-surface-local,var(--shadow-sm,var(--ui-legacy-shadow-surface))))] transition-colors duration-[var(--ui-motion-control,var(--default-transition-duration,var(--ui-legacy-motion-control,150ms)))] motion-reduce:transition-none placeholder:text-[color:var(--ui-placeholder-control,var(--ui-text-subtle))] focus:outline-none focus:ring-2 focus:ring-[var(--ui-ring)] disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1",
      className
    )}
    ref={ref}
    {...props}
  >
    {children}
    <SelectPrimitive.Icon asChild>
      <ChevronDown aria-hidden="true" className="h-4 w-4 opacity-60" />
    </SelectPrimitive.Icon>
  </SelectPrimitive.Trigger>
));

SelectTrigger.displayName = SelectPrimitive.Trigger.displayName;

export const SelectScrollUpButton = forwardRef<
  React.ElementRef<typeof SelectPrimitive.ScrollUpButton>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollUpButton>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.ScrollUpButton
    className={cn("flex cursor-default items-center justify-center py-1", className)}
    ref={ref}
    {...props}
  >
    <ChevronUp aria-hidden="true" className="h-4 w-4" />
  </SelectPrimitive.ScrollUpButton>
));

SelectScrollUpButton.displayName = SelectPrimitive.ScrollUpButton.displayName;

export const SelectScrollDownButton = forwardRef<
  React.ElementRef<typeof SelectPrimitive.ScrollDownButton>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollDownButton>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.ScrollDownButton
    className={cn("flex cursor-default items-center justify-center py-1", className)}
    ref={ref}
    {...props}
  >
    <ChevronDown aria-hidden="true" className="h-4 w-4" />
  </SelectPrimitive.ScrollDownButton>
));

SelectScrollDownButton.displayName = SelectPrimitive.ScrollDownButton.displayName;

export const SelectContent = forwardRef<
  React.ElementRef<typeof SelectPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content> & {
    portalContainer?: PortalHost;
    getFallbackFocus?: () => HTMLElement | null;
  }
>(({ children, className, position = "popper", portalContainer, getFallbackFocus, onCloseAutoFocus, ...props }, ref) => {
  const portalHost = usePortalHost(portalContainer);
  if (portalHost === null) return null;

  return (
    <SelectPrimitive.Portal container={portalHost}>
      <SelectPrimitive.Content
        className={cn(
          "relative z-[var(--ui-layer-overlay,var(--ui-legacy-layer-overlay,50))] max-h-96 min-w-32 overflow-hidden rounded-[var(--ui-radius-overlay-compact,var(--radius-md,var(--ui-legacy-radius-overlay-compact,0.375rem)))] border border-[var(--ui-border-default)] bg-[var(--ui-surface-panel)] text-[var(--ui-text-strong)] ui-elevation-overlay-compact shadow-[shadow:var(--ui-shadow-overlay,var(--ui-legacy-shadow-overlay-compact-local,var(--shadow-md,var(--ui-legacy-shadow-overlay-compact))))] data-[state=open]:animate-in data-[state=closed]:animate-out",
          position === "popper" &&
            "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
          className
        )}
        position={position}
        onCloseAutoFocus={withFocusFallback(onCloseAutoFocus, getFallbackFocus)}
        ref={ref}
        {...props}
      >
        <SelectScrollUpButton />
        <SelectPrimitive.Viewport
          className={cn(
            "p-1",
            position === "popper" &&
              "h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)]"
          )}
        >
          {children}
        </SelectPrimitive.Viewport>
        <SelectScrollDownButton />
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
});

SelectContent.displayName = SelectPrimitive.Content.displayName;

export const SelectLabel = forwardRef<
  React.ElementRef<typeof SelectPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Label>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.Label
    className={cn("px-2 py-1.5 text-xs font-semibold text-[var(--ui-text-muted)]", className)}
    ref={ref}
    {...props}
  />
));

SelectLabel.displayName = SelectPrimitive.Label.displayName;

export const SelectItem = forwardRef<
  React.ElementRef<typeof SelectPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(({ children, className, ...props }, ref) => (
  <SelectPrimitive.Item
    className={cn(
      "relative flex w-full cursor-default select-none items-center rounded-[var(--ui-radius-control-compact,var(--radius-sm,var(--ui-legacy-radius-control-compact,0.25rem)))] py-1.5 pl-8 pr-2 text-sm outline-none focus:bg-[var(--ui-surface-muted)] focus:text-[var(--ui-text-strong)] data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className
    )}
    ref={ref}
    {...props}
  >
    <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
      <SelectPrimitive.ItemIndicator>
        <Check aria-hidden="true" className="h-4 w-4" />
      </SelectPrimitive.ItemIndicator>
    </span>
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
  </SelectPrimitive.Item>
));

SelectItem.displayName = SelectPrimitive.Item.displayName;

export const SelectSeparator = forwardRef<
  React.ElementRef<typeof SelectPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.Separator
    className={cn("-mx-1 my-1 h-px bg-[var(--ui-border-default)]", className)}
    ref={ref}
    {...props}
  />
));

SelectSeparator.displayName = SelectPrimitive.Separator.displayName;

import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import { Check, ChevronRight, Circle } from "lucide-react";
import { forwardRef } from "react";
import { usePortalHost, type PortalHost } from "uiux-base-app-kit";
import { cn } from "../../lib/cn";
import { withFocusFallback } from "../../lib/focus-fallback";

export const DropdownMenu = DropdownMenuPrimitive.Root;
export const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;
export const DropdownMenuGroup = DropdownMenuPrimitive.Group;
export const DropdownMenuPortal = DropdownMenuPrimitive.Portal;
export const DropdownMenuSub = DropdownMenuPrimitive.Sub;
export const DropdownMenuRadioGroup = DropdownMenuPrimitive.RadioGroup;

export const DropdownMenuContent = forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content> & {
    portalContainer?: PortalHost;
    getFallbackFocus?: () => HTMLElement | null;
  }
>(({ className, sideOffset = 4, portalContainer, getFallbackFocus, onCloseAutoFocus, ...props }, ref) => {
  const portalHost = usePortalHost(portalContainer);
  if (portalHost === null) return null;

  return (
    <DropdownMenuPrimitive.Portal container={portalHost}>
      <DropdownMenuPrimitive.Content
        className={cn(
          "z-[var(--ui-layer-overlay,var(--ui-legacy-layer-overlay,50))] min-w-40 overflow-hidden rounded-[var(--ui-radius-overlay-compact,var(--radius-md,var(--ui-legacy-radius-overlay-compact,0.375rem)))] border border-[var(--ui-border-default)] bg-[var(--ui-surface-panel)] p-1 text-[var(--ui-text-strong)] ui-elevation-overlay-compact shadow-[shadow:var(--ui-shadow-overlay,var(--ui-legacy-shadow-overlay-compact-local,var(--shadow-md,var(--ui-legacy-shadow-overlay-compact))))] data-[state=open]:animate-in data-[state=closed]:animate-out",
          className
        )}
        onCloseAutoFocus={withFocusFallback(onCloseAutoFocus, getFallbackFocus)}
        ref={ref}
        sideOffset={sideOffset}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  );
});

DropdownMenuContent.displayName = DropdownMenuPrimitive.Content.displayName;

export const DropdownMenuItem = forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item> & {
    inset?: boolean;
  }
>(({ className, inset, ...props }, ref) => (
  <DropdownMenuPrimitive.Item
    className={cn(
      "relative flex cursor-default select-none items-center gap-2 rounded-[var(--ui-radius-control-compact,var(--radius-sm,var(--ui-legacy-radius-control-compact,0.25rem)))] px-2 py-1.5 text-sm outline-none transition-colors duration-[var(--ui-motion-control,var(--default-transition-duration,var(--ui-legacy-motion-control,150ms)))] motion-reduce:transition-none focus:bg-[var(--ui-surface-muted)] focus:text-[var(--ui-text-strong)] data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      inset && "pl-8",
      className
    )}
    ref={ref}
    {...props}
  />
));

DropdownMenuItem.displayName = DropdownMenuPrimitive.Item.displayName;

export const DropdownMenuCheckboxItem = forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.CheckboxItem>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.CheckboxItem>
>(({ children, className, checked, ...props }, ref) => (
  <DropdownMenuPrimitive.CheckboxItem
    checked={checked}
    className={cn(
      "relative flex cursor-default select-none items-center rounded-[var(--ui-radius-control-compact,var(--radius-sm,var(--ui-legacy-radius-control-compact,0.25rem)))] py-1.5 pl-8 pr-2 text-sm outline-none transition-colors duration-[var(--ui-motion-control,var(--default-transition-duration,var(--ui-legacy-motion-control,150ms)))] motion-reduce:transition-none focus:bg-[var(--ui-surface-muted)] focus:text-[var(--ui-text-strong)] data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className
    )}
    ref={ref}
    {...props}
  >
    <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
      <DropdownMenuPrimitive.ItemIndicator>
        <Check aria-hidden="true" className="h-4 w-4" />
      </DropdownMenuPrimitive.ItemIndicator>
    </span>
    {children}
  </DropdownMenuPrimitive.CheckboxItem>
));

DropdownMenuCheckboxItem.displayName =
  DropdownMenuPrimitive.CheckboxItem.displayName;

export const DropdownMenuRadioItem = forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.RadioItem>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.RadioItem>
>(({ children, className, ...props }, ref) => (
  <DropdownMenuPrimitive.RadioItem
    className={cn(
      "relative flex cursor-default select-none items-center rounded-[var(--ui-radius-control-compact,var(--radius-sm,var(--ui-legacy-radius-control-compact,0.25rem)))] py-1.5 pl-8 pr-2 text-sm outline-none transition-colors duration-[var(--ui-motion-control,var(--default-transition-duration,var(--ui-legacy-motion-control,150ms)))] motion-reduce:transition-none focus:bg-[var(--ui-surface-muted)] focus:text-[var(--ui-text-strong)] data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className
    )}
    ref={ref}
    {...props}
  >
    <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
      <DropdownMenuPrimitive.ItemIndicator>
        <Circle aria-hidden="true" className="h-2 w-2 fill-current" />
      </DropdownMenuPrimitive.ItemIndicator>
    </span>
    {children}
  </DropdownMenuPrimitive.RadioItem>
));

DropdownMenuRadioItem.displayName = DropdownMenuPrimitive.RadioItem.displayName;

export const DropdownMenuLabel = forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label> & {
    inset?: boolean;
  }
>(({ className, inset, ...props }, ref) => (
  <DropdownMenuPrimitive.Label
    className={cn(
      "px-2 py-1.5 text-xs font-semibold text-[var(--ui-text-muted)]",
      inset && "pl-8",
      className
    )}
    ref={ref}
    {...props}
  />
));

DropdownMenuLabel.displayName = DropdownMenuPrimitive.Label.displayName;

export const DropdownMenuSeparator = forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <DropdownMenuPrimitive.Separator
    className={cn("-mx-1 my-1 h-px bg-[var(--ui-border-default)]", className)}
    ref={ref}
    {...props}
  />
));

DropdownMenuSeparator.displayName = DropdownMenuPrimitive.Separator.displayName;

export const DropdownMenuShortcut = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) => (
  <span
    className={cn("ml-auto text-xs tracking-widest text-[var(--ui-text-muted)]", className)}
    {...props}
  />
);

export const DropdownMenuSubTrigger = forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.SubTrigger>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubTrigger> & {
    inset?: boolean;
  }
>(({ children, className, inset, ...props }, ref) => (
  <DropdownMenuPrimitive.SubTrigger
    className={cn(
      "flex cursor-default select-none items-center rounded-[var(--ui-radius-control-compact,var(--radius-sm,var(--ui-legacy-radius-control-compact,0.25rem)))] px-2 py-1.5 text-sm outline-none focus:bg-[var(--ui-surface-muted)] data-[state=open]:bg-[var(--ui-surface-muted)]",
      inset && "pl-8",
      className
    )}
    ref={ref}
    {...props}
  >
    {children}
    <ChevronRight aria-hidden="true" className="ml-auto h-4 w-4" />
  </DropdownMenuPrimitive.SubTrigger>
));

DropdownMenuSubTrigger.displayName =
  DropdownMenuPrimitive.SubTrigger.displayName;

export const DropdownMenuSubContent = forwardRef<
  React.ElementRef<typeof DropdownMenuPrimitive.SubContent>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubContent> & { portalContainer?: PortalHost }
>(({ className, portalContainer, ...props }, ref) => {
  const portalHost = usePortalHost(portalContainer);
  if (portalHost === null) return null;

  const content = (
    <DropdownMenuPrimitive.SubContent
      className={cn(
        "z-[var(--ui-layer-overlay,var(--ui-legacy-layer-overlay,50))] min-w-40 overflow-hidden rounded-[var(--ui-radius-overlay-compact,var(--radius-md,var(--ui-legacy-radius-overlay-compact,0.375rem)))] border border-[var(--ui-border-default)] bg-[var(--ui-surface-panel)] p-1 text-[var(--ui-text-strong)] ui-elevation-overlay-compact shadow-[shadow:var(--ui-shadow-overlay,var(--ui-legacy-shadow-overlay-compact-local,var(--shadow-md,var(--ui-legacy-shadow-overlay-compact))))]",
        className
      )}
      ref={ref}
      {...props}
    />
  );

  return portalHost === undefined ? content : (
    <DropdownMenuPortal container={portalHost}>{content}</DropdownMenuPortal>
  );
});

DropdownMenuSubContent.displayName =
  DropdownMenuPrimitive.SubContent.displayName;

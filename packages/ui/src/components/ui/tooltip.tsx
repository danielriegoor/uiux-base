import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { forwardRef } from "react";
import { usePortalHost, type PortalHost } from "uiux-base-app-kit";
import { cn } from "../../lib/cn";

export const TooltipProvider = TooltipPrimitive.Provider;
export const Tooltip = TooltipPrimitive.Root;
export const TooltipTrigger = TooltipPrimitive.Trigger;

export const TooltipContent = forwardRef<
  React.ElementRef<typeof TooltipPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content> & { portalContainer?: PortalHost }
>(({ className, sideOffset = 4, portalContainer, ...props }, ref) => {
  const portalHost = usePortalHost(portalContainer);
  if (portalHost === null) return null;

  return (
    <TooltipPrimitive.Portal container={portalHost}>
      <TooltipPrimitive.Content
        className={cn(
          "z-[var(--ui-layer-overlay,var(--ui-legacy-layer-overlay,50))] overflow-hidden rounded-[var(--ui-radius-overlay-compact,var(--radius-md,var(--ui-legacy-radius-overlay-compact,0.375rem)))] bg-[var(--ui-accent-solid)] px-3 py-1.5 text-xs text-[var(--ui-on-accent)] ui-elevation-overlay-compact shadow-[shadow:var(--ui-shadow-overlay,var(--ui-legacy-shadow-overlay-compact-local,var(--shadow-md,var(--ui-legacy-shadow-overlay-compact))))] data-[state=closed]:animate-out data-[state=open]:animate-in",
          className
        )}
        ref={ref}
        sideOffset={sideOffset}
        {...props}
      />
    </TooltipPrimitive.Portal>
  );
});

TooltipContent.displayName = TooltipPrimitive.Content.displayName;

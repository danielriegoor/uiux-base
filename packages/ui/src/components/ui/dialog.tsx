import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { forwardRef } from "react";
import { usePortalHost, type PortalHost } from "uiux-base-app-kit";
import { cn } from "../../lib/cn";
import { withFocusFallback } from "../../lib/focus-fallback";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;
export const DialogPortal = DialogPrimitive.Portal;

export const DialogOverlay = forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    className={cn(
      "ui-dialog-overlay fixed inset-0 z-[var(--ui-layer-overlay,var(--ui-legacy-layer-overlay,50))] bg-[var(--ui-overlay)]",
      className
    )}
    ref={ref}
    {...props}
  />
));

DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

export const DialogContent = forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
    portalContainer?: PortalHost;
    getFallbackFocus?: () => HTMLElement | null;
  }
>(({ children, className, portalContainer, getFallbackFocus, onCloseAutoFocus, ...props }, ref) => {
  const portalHost = usePortalHost(portalContainer);
  if (portalHost === null) return null;

  return (
    <DialogPortal container={portalHost}>
      <DialogOverlay />
      <DialogPrimitive.Content
        className={cn(
          "ui-dialog-content fixed left-1/2 top-1/2 z-[var(--ui-layer-overlay,var(--ui-legacy-layer-overlay,50))] grid max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 overflow-y-auto overscroll-contain rounded-[var(--ui-radius-overlay,var(--radius-lg,var(--ui-legacy-radius-overlay,0.5rem)))] border border-[var(--ui-border-default)] bg-[var(--ui-surface-panel)] p-[var(--ui-space-overlay,calc(var(--spacing,0.25rem)*6))] text-[var(--ui-text-strong)] ui-elevation-overlay shadow-[shadow:var(--ui-shadow-overlay,var(--ui-legacy-shadow-overlay-local,var(--shadow-lg,var(--ui-legacy-shadow-overlay))))] focus:outline-none",
          className
        )}
        onCloseAutoFocus={withFocusFallback(onCloseAutoFocus, getFallbackFocus)}
        ref={ref}
        {...props}
      >
        {children}
        <DialogPrimitive.Close className="absolute right-4 top-4 inline-flex h-11 w-11 items-center justify-center rounded-[var(--ui-radius-control,var(--radius-md,var(--ui-legacy-radius-control,0.375rem)))] text-[var(--ui-text-muted)] transition-colors duration-[var(--ui-motion-control,var(--default-transition-duration,var(--ui-legacy-motion-control,150ms)))] motion-reduce:transition-none hover:bg-[var(--ui-surface-muted)] hover:text-[var(--ui-text-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--ui-ring)] disabled:pointer-events-none">
          <X aria-hidden="true" className="h-4 w-4" />
          <span className="sr-only">Fechar dialog</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPortal>
  );
});

DialogContent.displayName = DialogPrimitive.Content.displayName;

export function DialogHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex flex-col gap-2 text-left", className)}
      {...props}
    />
  );
}

export function DialogFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    />
  );
}

export const DialogTitle = forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    className={cn("text-lg font-semibold text-[var(--ui-text-strong)]", className)}
    ref={ref}
    {...props}
  />
));

DialogTitle.displayName = DialogPrimitive.Title.displayName;

export const DialogDescription = forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    className={cn("text-sm leading-6 text-[var(--ui-text-muted)]", className)}
    ref={ref}
    {...props}
  />
));

DialogDescription.displayName = DialogPrimitive.Description.displayName;

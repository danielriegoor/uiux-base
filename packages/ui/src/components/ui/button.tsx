import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

export const buttonVariants = cva(
  "inline-flex min-h-[var(--ui-size-control,calc(var(--spacing,0.25rem)*11))] items-center justify-center gap-[var(--ui-space-control-gap,calc(var(--spacing,0.25rem)*2))] rounded-[var(--ui-radius-control,var(--radius-md,var(--ui-legacy-radius-control,0.375rem)))] text-sm font-medium transition-colors duration-[var(--ui-motion-control,var(--default-transition-duration,var(--ui-legacy-motion-control,150ms)))] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ui-ring)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-[var(--ui-accent-solid)] text-[var(--ui-on-accent)] hover:bg-[var(--ui-accent-hover)]",
        secondary: "bg-[var(--ui-surface-muted)] text-[var(--ui-text-strong)] hover:bg-[var(--ui-border-default)]",
        outline:
          "border border-[color:var(--ui-border-control,var(--ui-border-strong))] bg-[var(--ui-surface-panel)] text-[var(--ui-text-body)] hover:bg-[var(--ui-surface-subtle)]",
        ghost: "text-[var(--ui-text-body)] hover:bg-[var(--ui-surface-muted)] hover:text-[var(--ui-text-strong)]",
        destructive: "bg-[var(--ui-danger-solid)] text-[var(--ui-on-accent)] hover:bg-[var(--ui-danger-hover)]"
      },
      size: {
        sm: "h-[var(--ui-size-control,calc(var(--spacing,0.25rem)*11))] px-[var(--ui-space-button-x,calc(var(--spacing,0.25rem)*3))]",
        md: "h-[var(--ui-size-control,calc(var(--spacing,0.25rem)*11))] px-[var(--ui-space-button-x,calc(var(--spacing,0.25rem)*4))]",
        lg: "h-[var(--ui-size-control,calc(var(--spacing,0.25rem)*11))] px-[var(--ui-space-button-x,calc(var(--spacing,0.25rem)*5))]",
        icon: "h-[var(--ui-size-control,calc(var(--spacing,0.25rem)*11))] w-[var(--ui-size-control,calc(var(--spacing,0.25rem)*11))] p-0"
      }
    },
    defaultVariants: {
      variant: "default",
      size: "md"
    }
  }
);

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({
  asChild = false,
  className,
  size,
  type = "button",
  variant,
  ...props
}, ref) => {
  const Component = asChild ? Slot : "button";

  return (
    <Component
      className={cn(buttonVariants({ variant, size }), className)}
      ref={ref}
      type={asChild ? undefined : type}
      {...props}
    />
  );
});

Button.displayName = "Button";

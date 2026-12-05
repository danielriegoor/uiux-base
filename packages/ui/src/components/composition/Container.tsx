import type { ComponentPropsWithoutRef } from "react";
import { cn } from "../../lib/cn";

export type ContainerProps = ComponentPropsWithoutRef<"div">;

export function Container({ className, ...props }: ContainerProps) {
  return (
    <div
      {...props}
      className={cn(
        "mx-auto w-full min-w-0 max-w-7xl px-[var(--ui-space-component-lg,1rem)] sm:px-[var(--ui-space-component-xl,1.5rem)]",
        className
      )}
    />
  );
}

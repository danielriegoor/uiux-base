import type { ComponentPropsWithoutRef } from "react";
import { cn } from "../../lib/cn";

export type SectionProps = ComponentPropsWithoutRef<"section">;

export function Section({ className, ...props }: SectionProps) {
  return (
    <section
      {...props}
      className={cn(
        "grid min-w-0 gap-[var(--ui-space-component-xl,1.5rem)] py-[var(--ui-space-layout-section,2rem)]",
        className
      )}
    />
  );
}

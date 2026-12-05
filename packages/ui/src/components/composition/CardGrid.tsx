import type { ComponentPropsWithoutRef } from "react";
import { cn } from "../../lib/cn";

export type CardGridProps = ComponentPropsWithoutRef<"div"> & {
  columns?: 2 | 3 | 4;
};

const columnsByWidth = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4"
};

export function CardGrid({ className, columns = 3, ...props }: CardGridProps) {
  return (
    <div
      {...props}
      className={cn(
        "grid min-w-0 grid-cols-1 items-start gap-[var(--ui-space-component-lg,1rem)]",
        columnsByWidth[columns],
        className
      )}
    />
  );
}

import type { HTMLAttributes } from "react";
import { cn } from "../../lib/cn";

export type SkeletonProps = HTMLAttributes<HTMLDivElement>;

export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      className={cn("animate-pulse [animation-duration:var(--ui-motion-pulse,var(--ui-legacy-motion-pulse,2s))] motion-reduce:animate-none rounded-[var(--ui-radius-control,var(--radius-md,var(--ui-legacy-radius-control,0.375rem)))] bg-[var(--ui-border-default)]", className)}
      {...props}
    />
  );
}

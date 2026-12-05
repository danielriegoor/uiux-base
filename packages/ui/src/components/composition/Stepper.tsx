import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "../../lib/cn";

export type StepperStep = {
  id: string;
  title: ReactNode;
  description?: ReactNode;
};

export type StepperProps = Omit<ComponentPropsWithoutRef<"ol">, "children" | "reversed" | "start" | "type"> & {
  steps: readonly StepperStep[];
  currentStepId: string;
};

export function Stepper({ className, currentStepId, steps, ...props }: StepperProps) {
  return (
    <ol
      role="list"
      {...props}
      className={cn("m-0 grid min-w-0 list-none gap-[var(--ui-space-component-sm,0.5rem)] p-0", className)}
    >
      {steps.map(({ description, id, title }, index) => {
        const isCurrent = id === currentStepId;

        return (
          <li
            aria-current={isCurrent ? "step" : undefined}
            className={cn(
              "flex min-w-0 items-start gap-[var(--ui-space-component-md,0.75rem)] rounded-[var(--ui-radius-surface,0.5rem)] border p-[var(--ui-space-component-md,0.75rem)] text-sm",
              isCurrent
                ? "border-[var(--ui-accent-border)] bg-[var(--ui-accent-surface)]"
                : "border-[var(--ui-border-default)] bg-[var(--ui-surface-panel)]"
            )}
            key={id}
          >
            <span
              aria-hidden="true"
              className={cn(
                "grid min-h-6 min-w-6 shrink-0 place-items-center rounded-full border px-1 text-xs font-semibold tabular-nums",
                isCurrent
                  ? "border-transparent bg-[var(--ui-accent-solid)] text-[var(--ui-on-accent)]"
                  : "border-[var(--ui-border-default)] text-[var(--ui-text-body)]"
              )}
            >
              {index + 1}
            </span>
            <div className="min-w-0 wrap-anywhere">
              <div
                className={cn(
                  "leading-6 text-[var(--ui-text-strong)]",
                  isCurrent ? "font-semibold" : "font-medium"
                )}
              >
                {title}
              </div>
              {description != null && (
                <div className="leading-6 text-[var(--ui-text-muted)]">{description}</div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

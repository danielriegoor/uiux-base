import { useId, type ReactNode } from "react";
import { cn } from "../../lib/cn";

export type FormSectionProps = {
  title: string;
  children: ReactNode;
  description?: string;
  className?: string;
};

export function FormSection({
  children,
  className,
  description,
  title
}: FormSectionProps) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        "grid gap-[var(--ui-space-surface,calc(var(--spacing,0.25rem)*5))] rounded-[var(--ui-radius-surface,var(--radius-lg,var(--ui-legacy-radius-surface,0.5rem)))] border border-[var(--ui-border-default)] bg-[var(--ui-surface-panel)] p-[var(--ui-space-surface,calc(var(--spacing,0.25rem)*5))]",
        className
      )}
      role="group"
    >
      <div className="space-y-1">
        <h2 className="text-base font-semibold text-[var(--ui-text-strong)]" id={titleId}>
          {title}
        </h2>
        {description ? (
          <p className="text-sm leading-6 text-[var(--ui-text-muted)]">{description}</p>
        ) : null}
      </div>
      <div className="grid gap-4">{children}</div>
    </section>
  );
}

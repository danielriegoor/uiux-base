import { LoaderCircle } from "lucide-react";
import { cn } from "../../lib/cn";

export type LoadingStateProps = {
  title: string;
  description?: string;
  className?: string;
};

export function LoadingState({
  className,
  description = "Aguarde enquanto preparamos as informacoes.",
  title
}: LoadingStateProps) {
  return (
    <section
      aria-live="polite"
      className={cn(
        "flex items-center gap-3 rounded-[var(--ui-radius-surface,var(--radius-lg,var(--ui-legacy-radius-surface,0.5rem)))] border border-[var(--ui-border-default)] bg-[var(--ui-surface-panel)] p-[var(--ui-space-surface,calc(var(--spacing,0.25rem)*4))] text-[var(--ui-text-body)]",
        className
      )}
      role="status"
    >
      <LoaderCircle aria-hidden="true" className="h-5 w-5 animate-spin [animation-duration:var(--ui-motion-loading,var(--ui-legacy-motion-loading,1s))] motion-reduce:animate-none" />
      <div className="space-y-1">
        <h2 className="text-sm font-semibold text-[var(--ui-text-strong)]">{title}</h2>
        {description ? (
          <p className="text-sm leading-6 text-[var(--ui-text-muted)]">{description}</p>
        ) : null}
      </div>
    </section>
  );
}

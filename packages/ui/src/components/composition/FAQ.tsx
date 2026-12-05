import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "../../lib/cn";

export type FAQItem = {
  id: string;
  question: string;
  answer: ReactNode;
};

export type FAQProps = Omit<ComponentPropsWithoutRef<"div">, "children"> & {
  items: readonly FAQItem[];
};

export function FAQ({ className, items, ...props }: FAQProps) {
  return (
    <div {...props} className={cn("grid min-w-0 gap-[var(--ui-space-component-sm,0.5rem)]", className)}>
      {items.map(({ answer, id, question }) => (
        <details
          className="min-w-0 rounded-[var(--ui-radius-surface,0.5rem)] border border-[var(--ui-border-default)] bg-[var(--ui-surface-panel)]"
          key={id}
        >
          <summary className="min-h-11 cursor-pointer content-center wrap-anywhere rounded-[inherit] px-[var(--ui-space-surface,1rem)] py-[var(--ui-space-component-sm,0.5rem)] text-sm font-semibold text-[var(--ui-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-ring)]">
            {question}
          </summary>
          <div className="wrap-anywhere px-[var(--ui-space-surface,1rem)] pb-[var(--ui-space-component-lg,1rem)] text-sm leading-6 text-[var(--ui-text-body)]">
            {answer}
          </div>
        </details>
      ))}
    </div>
  );
}

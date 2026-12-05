import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

export type SectionHeadingProps = {
  title: ReactNode;
  description?: ReactNode;
  headingLevel?: 1 | 2 | 3;
  headingId?: string;
  className?: string;
};

export function SectionHeading({
  className,
  description,
  headingId,
  headingLevel = 2,
  title
}: SectionHeadingProps) {
  const Heading = headingLevel === 1 ? "h1" : headingLevel === 2 ? "h2" : "h3";

  return (
    <header className={cn("grid min-w-0 gap-[var(--ui-space-component-sm,0.5rem)]", className)}>
      <Heading
        className={cn(
          "wrap-anywhere font-semibold text-[var(--ui-text-strong)]",
          headingLevel === 1 ? "text-2xl/tight sm:text-3xl/tight" : "text-xl/tight sm:text-2xl/tight"
        )}
        id={headingId}
      >
        {title}
      </Heading>
      {description != null && (
        <div className="max-w-3xl wrap-anywhere text-sm leading-6 text-[var(--ui-text-muted)]">
          {description}
        </div>
      )}
    </header>
  );
}

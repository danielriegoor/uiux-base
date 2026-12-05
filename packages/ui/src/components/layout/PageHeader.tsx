import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

export type PageHeaderProps = {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
  headingLevel?: 1 | 2 | 3;
};

export function PageHeader({
  actions,
  children,
  className,
  description,
  headingLevel = 1,
  title
}: PageHeaderProps) {
  const Heading = headingLevel === 1 ? "h1" : headingLevel === 2 ? "h2" : "h3";

  return (
    <header className={cn("min-w-0 space-y-4 border-b border-[var(--ui-border-default)] pb-4", className)}>
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 basis-56 space-y-2">
          <Heading className={cn(
            "break-words font-semibold leading-tight text-[var(--ui-text-strong)]",
            headingLevel === 1 ? "text-2xl sm:text-3xl" : "text-xl sm:text-2xl"
          )}>
            {title}
          </Heading>
          {description ? (
            <div className="max-w-3xl break-words text-sm leading-6 text-[var(--ui-text-muted)]">
              {description}
            </div>
          ) : null}
        </div>
        {actions ? <div className="flex min-w-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {children}
    </header>
  );
}

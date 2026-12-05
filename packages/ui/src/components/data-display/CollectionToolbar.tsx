import { ListFilter } from "lucide-react";
import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "../../lib/cn";
import { Button } from "../ui/button";
import { Input } from "../ui/input";

export type CollectionToolbarProps = {
  className?: string;
  search?: {
    value: string;
    onChange: (value: string) => void;
    label: string;
    placeholder?: string;
  };
  filters?: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    label?: string;
    count?: number;
    children: ReactNode;
  };
  view?: {
    value: string;
    onChange: (value: string) => void;
    options: ReadonlyArray<{ id: string; label: string; icon?: ReactNode }>;
    label?: string;
  };
  resultLabel?: ReactNode;
  actions?: ReactNode;
};

export function CollectionToolbar({
  actions,
  className,
  filters,
  resultLabel,
  search,
  view
}: CollectionToolbarProps) {
  const filtersId = useId();
  const filtersTrigger = useRef<HTMLButtonElement>(null);
  const filtersLabel = filters?.label ?? "Filtros";
  const activeFilters = filters?.count ?? 0;

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (
      event.key !== "Escape" || event.defaultPrevented || !filters?.open ||
      !(event.target instanceof Node) || !event.currentTarget.contains(event.target)
    ) return;

    // Events from a portaled menu still bubble through its React parents.
    event.preventDefault();
    event.stopPropagation();
    filters.onOpenChange(false);
    filtersTrigger.current?.focus();
  }

  return (
    <div className={cn("min-w-0 space-y-3", className)} onKeyDown={onKeyDown}>
      <div className="flex min-w-0 flex-wrap items-center gap-3">
        {search ? (
          <Input
            aria-label={search.label}
            className="min-w-0 flex-1 basis-48"
            onChange={(event) => search.onChange(event.target.value)}
            placeholder={search.placeholder}
            type="search"
            value={search.value}
          />
        ) : null}
        {filters ? (
          <Button
            aria-controls={filtersId}
            aria-expanded={filters.open}
            aria-label={activeFilters ? filtersLabel + ", " + activeFilters : undefined}
            onClick={() => filters.onOpenChange(!filters.open)}
            ref={filtersTrigger}
            variant="outline"
          >
            <ListFilter aria-hidden="true" size={16} />
            {filtersLabel}
            {activeFilters ? <span>{activeFilters}</span> : null}
          </Button>
        ) : null}
        {view ? (
          <div aria-label={view.label ?? "Visualização"} className="flex min-w-0 flex-wrap gap-1" role="group">
            {view.options.map((option) => (
              <Button
                aria-pressed={view.value === option.id}
                key={option.id}
                onClick={() => view.onChange(option.id)}
                size="sm"
                variant={view.value === option.id ? "default" : "outline"}
              >
                {option.icon ? <span aria-hidden="true">{option.icon}</span> : null}
                {option.label}
              </Button>
            ))}
          </div>
        ) : null}
        {actions ? <div className="flex min-w-0 flex-wrap items-center gap-2">{actions}</div> : null}
        {resultLabel !== undefined && resultLabel !== null ? (
          <div className="min-w-0 break-words text-sm text-[var(--ui-text-muted)]" role="status">{resultLabel}</div>
        ) : null}
      </div>
      {filters ? (
        <section
          aria-label={filtersLabel}
          className="min-w-0 rounded-[var(--ui-radius-surface,var(--radius-lg,0.5rem))] border border-[var(--ui-border-default)] bg-[var(--ui-surface-panel)] p-[var(--ui-space-surface,1rem)]"
          hidden={!filters.open}
          id={filtersId}
        >
          {filters.children}
        </section>
      ) : null}
    </div>
  );
}

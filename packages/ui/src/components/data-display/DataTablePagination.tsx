import type { Table } from "@tanstack/react-table";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "../ui/button";
import { cn } from "../../lib/cn";

export type DataTablePaginationProps<TData> = {
  className?: string;
  pageSizeOptions?: number[];
  pageInfo?: { pageCount?: number; hasNext: boolean };
  table: Table<TData>;
};

export function DataTablePagination<TData>({
  className,
  pageInfo,
  pageSizeOptions = [10, 25, 50],
  table
}: DataTablePaginationProps<TData>) {
  const pageIndex = table.getState().pagination.pageIndex;
  const pageSize = table.getState().pagination.pageSize;
  const pageCount = pageInfo ? pageInfo.pageCount : table.getPageCount();
  const sizes = pageSizeOptions.includes(pageSize) ? pageSizeOptions : [pageSize, ...pageSizeOptions];

  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-t border-[var(--ui-border-default)] p-3 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <p className="text-sm text-[var(--ui-text-muted)]">
        Pagina {pageIndex + 1}{pageCount === undefined ? null : " de " + Math.max(pageCount, 1)}
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-[var(--ui-text-muted)]">
          Linhas por pagina
          <select
            aria-label="Linhas por pagina"
            className="h-[var(--ui-size-control,calc(var(--spacing,0.25rem)*9))] rounded-[var(--ui-radius-control,var(--radius-md,var(--ui-legacy-radius-control,0.375rem)))] border border-[color:var(--ui-border-control,var(--ui-border-strong))] bg-[var(--ui-surface-panel)] px-2 text-sm text-[var(--ui-text-strong)] ui-elevation-surface shadow-[shadow:var(--ui-shadow-surface,var(--ui-legacy-shadow-surface-local,var(--shadow-sm,var(--ui-legacy-shadow-surface))))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ui-ring)]"
            onChange={(event) => {
              table.setPagination({ pageIndex: 0, pageSize: Number(event.target.value) });
            }}
            value={pageSize}
          >
            {sizes.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-center gap-2">
          <Button
            disabled={!table.getCanPreviousPage()}
            onClick={() => {
              table.previousPage();
            }}
            size="sm"
            variant="outline"
          >
            <ChevronLeft aria-hidden="true" className="h-4 w-4" />
            Pagina anterior
          </Button>
          <Button
            disabled={!(pageInfo?.hasNext ?? table.getCanNextPage())}
            onClick={() => {
              table.nextPage();
            }}
            size="sm"
            variant="outline"
          >
            Proxima pagina
            <ChevronRight aria-hidden="true" className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

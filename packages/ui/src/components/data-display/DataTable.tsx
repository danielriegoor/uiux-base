import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown
} from "lucide-react";
import { useMemo, useState, type JSX, type ReactNode } from "react";
import {
  flexRender,
  functionalUpdate,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type CellContext,
  type ColumnDef,
  type OnChangeFn,
  type PaginationState,
  type Row,
  type SortingState
} from "@tanstack/react-table";
import { ErrorState } from "../feedback/ErrorState";
import { LoadingState } from "../feedback/LoadingState";
import { cn } from "../../lib/cn";
import { DataTableEmptyState } from "./DataTableEmptyState";
import { DataTablePagination } from "./DataTablePagination";
import { DataTableToolbar } from "./DataTableToolbar";

export type DataTableState = {
  pagination: PaginationState;
  sorting: SortingState;
  globalFilter: string;
};

export type ManualDataTableOptions = {
  state: DataTableState;
  onStateChange: (next: DataTableState) => void;
} & (
  | { totalRows: number; hasNext?: boolean }
  | { totalRows?: undefined; hasNext: boolean }
);

type DataTableRowId<TData> = (originalRow: TData, index: number, parent?: Row<TData>) => string;

export type DataTableProps<TData> = {
  className?: string;
  columns: ColumnDef<TData>[];
  data: TData[];
  emptyDescription?: string;
  emptyTitle?: string;
  error?: boolean | string;
  errorTitle?: string;
  getRowId?: DataTableRowId<TData>;
  initialPageSize?: number;
  loading?: boolean;
  manual?: undefined;
  refreshing?: boolean;
  showToolbar?: boolean;
  pageSizeOptions?: number[];
  renderRowActions?: (row: Row<TData>) => ReactNode;
  rowActionsLabel?: string;
  searchPlaceholder?: string;
  tableDescription?: ReactNode;
  tableLabel: string;
  toolbarActions?: ReactNode;
};

export type ManualDataTableProps<TData> = Omit<DataTableProps<TData>, "getRowId" | "manual"> & {
  getRowId: DataTableRowId<TData>;
  manual: ManualDataTableOptions;
};

function RowActionsCell<TData>({ row, table }: CellContext<TData, unknown>) {
  const meta = table.options.meta as Pick<DataTableProps<TData>, "renderRowActions"> | undefined;
  return <div className="flex justify-end">{meta?.renderRowActions?.(row)}</div>;
}

function SortIndicator({ direction }: { direction: false | "asc" | "desc" }) {
  if (direction === "asc") {
    return <ArrowUp aria-hidden="true" className="h-3.5 w-3.5" />;
  }

  if (direction === "desc") {
    return <ArrowDown aria-hidden="true" className="h-3.5 w-3.5" />;
  }

  return <ArrowUpDown aria-hidden="true" className="h-3.5 w-3.5" />;
}

export function DataTable<TData>(props: ManualDataTableProps<TData>): JSX.Element;
export function DataTable<TData>(props: DataTableProps<TData>): JSX.Element;
export function DataTable<TData>({
  className,
  columns,
  data,
  emptyDescription,
  emptyTitle,
  error,
  errorTitle = "Falha ao carregar registros",
  getRowId,
  initialPageSize = 10,
  loading = false,
  manual,
  pageSizeOptions = [10, 25, 50],
  renderRowActions,
  refreshing = false,
  rowActionsLabel = "Acoes",
  searchPlaceholder,
  showToolbar = true,
  tableDescription,
  tableLabel,
  toolbarActions
}: DataTableProps<TData> | ManualDataTableProps<TData>) {
  const [clientSorting, setClientSorting] = useState<SortingState>([]);
  const [clientFilter, setClientFilter] = useState("");
  const [clientPagination, setClientPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: initialPageSize
  });
  const state = manual?.state ?? {
    globalFilter: clientFilter, pagination: clientPagination, sorting: clientSorting
  };

  const hasRowActions = Boolean(renderRowActions);
  const tableColumns = useMemo<ColumnDef<TData>[]>(
    () =>
      hasRowActions
        ? [
            ...columns,
            {
              cell: RowActionsCell<TData>,
              enableSorting: false,
              header: rowActionsLabel,
              id: "__row_actions"
            }
          ]
        : columns,
    [columns, hasRowActions, rowActionsLabel]
  );

  const updateGlobalFilter = (globalFilter: string) => {
    if (manual) {
      manual.onStateChange({ ...state, globalFilter, pagination: { ...state.pagination, pageIndex: 0 } });
      return;
    }
    setClientFilter(globalFilter);
    setClientPagination((current) => ({ ...current, pageIndex: 0 }));
  };

  const handlePaginationChange: OnChangeFn<PaginationState> = (updater) => {
    if (manual) {
      const next = functionalUpdate(updater, state.pagination);
      const pagination = next.pageSize === state.pagination.pageSize ? next : { ...next, pageIndex: 0 };
      manual.onStateChange({ ...state, pagination });
      return;
    }
    setClientPagination(updater);
  };

  const handleSortingChange: OnChangeFn<SortingState> = (updater) => {
    if (manual) {
      const sorting = functionalUpdate(updater, state.sorting);
      manual.onStateChange({ ...state, sorting, pagination: { ...state.pagination, pageIndex: 0 } });
      return;
    }
    setClientSorting(updater);
  };

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Table owns the table instance methods.
  const table = useReactTable({
    columns: tableColumns,
    data,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: manual ? undefined : getFilteredRowModel(),
    getPaginationRowModel: manual ? undefined : getPaginationRowModel(),
    getRowId,
    getSortedRowModel: manual ? undefined : getSortedRowModel(),
    globalFilterFn: "includesString",
    manualFiltering: Boolean(manual),
    manualPagination: Boolean(manual),
    manualSorting: Boolean(manual),
    meta: { renderRowActions },
    onGlobalFilterChange: manual
      ? (updater) => updateGlobalFilter(functionalUpdate(updater, state.globalFilter))
      : setClientFilter,
    onPaginationChange: handlePaginationChange,
    onSortingChange: handleSortingChange,
    pageCount: manual && manual.totalRows === undefined ? -1 : undefined,
    rowCount: manual?.totalRows,
    state
  });

  const visibleRows = table.getRowModel().rows;
  const totalRows = manual ? manual.totalRows : table.getFilteredRowModel().rows.length;
  const resultLabel = totalRows === undefined ? undefined : totalRows + (totalRows === 1 ? " registro" : " registros");
  const pageInfo = manual ? {
    pageCount: manual.totalRows === undefined ? undefined : table.getPageCount(),
    hasNext: manual.hasNext ?? table.getCanNextPage()
  } : undefined;

  if (loading) {
    return (
      <LoadingState
        className={className}
        description="Aguarde enquanto os dados da tabela sao preparados."
        title="Carregando registros"
      />
    );
  }

  if (error) {
    return (
      <ErrorState
        className={className}
        description={
          typeof error === "string"
            ? error
            : "Nao foi possivel carregar os registros."
        }
        title={errorTitle}
      />
    );
  }

  return (
    <section
      aria-label={tableLabel}
      className={cn(
        "min-w-0 overflow-hidden rounded-[var(--ui-radius-surface,var(--radius-lg,var(--ui-legacy-radius-surface,0.5rem)))] border border-[var(--ui-border-default)] bg-[var(--ui-surface-panel)] ui-elevation-surface shadow-[shadow:var(--ui-shadow-surface,var(--ui-legacy-shadow-surface-local,var(--shadow-sm,var(--ui-legacy-shadow-surface))))]",
        className
      )}
    >
      {showToolbar ? (
        <DataTableToolbar
          actions={toolbarActions}
          filterValue={state.globalFilter}
          onFilterChange={updateGlobalFilter}
          resultLabel={resultLabel}
          searchPlaceholder={searchPlaceholder}
        />
      ) : null}
      {refreshing ? (
        <p className="border-b border-[var(--ui-border-default)] px-3 py-2 text-sm text-[var(--ui-text-muted)]" role="status">
          Atualizando registros…
        </p>
      ) : null}
      {tableDescription ? (
        <div className="border-b border-[var(--ui-border-default)] px-3 py-2 text-sm leading-6 text-[var(--ui-text-muted)]">
          {tableDescription}
        </div>
      ) : null}
      <div
        aria-label={"Rolagem horizontal da tabela " + tableLabel}
        className="overflow-x-auto focus-visible:ring-2 focus-visible:ring-[var(--ui-ring)] focus-visible:ring-inset"
        role="region"
        tabIndex={0}
      >
        <table
          aria-busy={refreshing || undefined}
          aria-label={tableLabel}
          className="min-w-[720px] table-auto border-collapse text-left text-sm"
        >
          <thead className="bg-[var(--ui-surface-subtle)] text-xs uppercase text-[var(--ui-text-muted)]">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  const ariaSort =
                    sorted === "asc"
                      ? "ascending"
                      : sorted === "desc"
                        ? "descending"
                        : undefined;

                  return (
                    <th
                      aria-sort={ariaSort}
                      className="border-b border-[var(--ui-border-default)] px-3 py-3 font-semibold"
                      key={header.id}
                      scope="col"
                    >
                      {header.isPlaceholder ? null : header.column.getCanSort() ? (
                        <button
                          className="inline-flex items-center gap-2 rounded-[var(--ui-radius-control-compact,var(--radius-sm,var(--ui-legacy-radius-control-compact,0.25rem)))] text-left font-semibold text-[var(--ui-text-muted)] transition-colors hover:text-[var(--ui-text-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ui-ring)]"
                          onClick={header.column.getToggleSortingHandler()}
                          type="button"
                        >
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                          <SortIndicator direction={sorted} />
                        </button>
                      ) : (
                        flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-[var(--ui-border-default)] text-[var(--ui-text-body)]">
            {visibleRows.length > 0 ? (
              visibleRows.map((row) => (
                <tr className="hover:bg-[var(--ui-surface-subtle)]" key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <td className="px-3 py-3 align-middle" key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td className="px-3 py-6" colSpan={tableColumns.length}>
                  <DataTableEmptyState
                    description={emptyDescription}
                    title={emptyTitle}
                  />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <DataTablePagination pageInfo={pageInfo} pageSizeOptions={pageSizeOptions} table={table} />
    </section>
  );
}

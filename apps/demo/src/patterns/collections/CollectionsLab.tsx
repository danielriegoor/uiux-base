import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Button, Card, CardDescription, CardTitle, CollectionToolbar, DataTable, ErrorState,
  Field, PageHeader, type DataTableProps, type DataTableState
} from "uiux-base";
import { InboxRecipe } from "./InboxRecipe";
import { pageSizes, readFixturePage, readQuery, statusLabels, writeQuery, type CollectionQuery, type CollectionRecord } from "./collection-fixture";

const columns: DataTableProps<CollectionRecord>["columns"] = [
  { accessorKey: "title", header: "Registro" },
  { accessorKey: "status", header: "Status", enableSorting: false, cell: ({ row }) => statusLabels[row.original.status] },
  { accessorKey: "owner", header: "Responsável", enableSorting: false },
  { accessorKey: "priority", header: "Prioridade" }
];

const collectionSelectClass = "h-11 w-full rounded-[var(--ui-radius-control,var(--radius-md,0.375rem))] border border-[color:var(--ui-border-control,var(--ui-border-strong))] bg-[var(--ui-surface-panel)] px-3 text-sm text-[var(--ui-text-strong)]";

function simulateLocalRefresh(signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", finish);
      resolve();
    };
    const timer = setTimeout(finish, 900);
    if (signal.aborted) finish();
    else signal.addEventListener("abort", finish, { once: true });
  });
}

type CollectionControlsProps = {
  query: CollectionQuery;
  totalRows: number;
  onChange: (changes: Partial<CollectionQuery>) => void;
};

function CollectionControls({ query, totalRows, onChange }: CollectionControlsProps) {
  const [openFilters, setOpenFilters] = useState(false);
  const [lastAppliedQuery, setLastAppliedQuery] = useState(query.q);
  const [draft, setDraft] = useState(query.q);

  if (lastAppliedQuery !== query.q) {
    setLastAppliedQuery(query.q);
    setDraft(query.q);
  }

  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      const text = draft.trim();
      setDraft(text);
      onChange({ q: text, page: 1 });
    }}>
      <CollectionToolbar
        actions={<Button className="h-auto min-h-11 whitespace-normal py-2" type="submit" variant="outline">Aplicar busca</Button>}
        filters={{
          count: query.status === "all" ? 0 : 1,
          label: "Filtros dos registros",
          onOpenChange: setOpenFilters,
          open: openFilters,
          children: (
            <Field
              className="min-w-0 max-w-sm"
              label="Status dos registros"
              renderControl={(getControlProps) => (
                <select
                  {...getControlProps()}
                  className={collectionSelectClass}
                  onChange={(event) => {
                    const status = event.currentTarget.value as CollectionQuery["status"];
                    onChange({ status, page: 1 });
                  }}
                  value={query.status}
                >
                  <option value="all">Todos os estados</option>
                  <option value="active">Ativos</option>
                  <option value="review">Em revisão</option>
                  <option value="archived">Arquivados</option>
                </select>
              )}
            />
          )
        }}
        resultLabel={totalRows === 1 ? "1 registro encontrado" : totalRows + " registros encontrados"}
        search={{ label: "Buscar registros", onChange: setDraft, placeholder: "Nome ou termo do índice", value: draft }}
        view={{
          label: "Visualização dos registros",
          onChange: (next) => onChange({ view: next === "cards" ? "cards" : "table" }),
          options: [{ id: "table", label: "Tabela" }, { id: "cards", label: "Cartões" }],
          value: query.view
        }}
      />
    </form>
  );
}

function CollectionCards({ rows, page, pageCount, onPage }: {
  rows: CollectionRecord[];
  page: number;
  pageCount: number;
  onPage: (page: number) => void;
}) {
  return (
    <>
      {rows.length ? (
        <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((record) => (
            <Card key={record.id}>
              <CardTitle as="h3">{record.title}</CardTitle>
              <CardDescription>{statusLabels[record.status]} · {record.owner}</CardDescription>
            </Card>
          ))}
        </div>
      ) : <p className="text-sm text-[var(--ui-text-muted)]">Nenhum registro para os filtros aplicados.</p>}
      <div aria-label="Paginação dos cartões" className="flex min-w-0 flex-wrap items-center gap-2" role="group">
        <span className="text-sm text-[var(--ui-text-muted)]">Página {page} de {pageCount}</span>
        <Button disabled={page === 1} onClick={() => onPage(page - 1)} variant="outline">Anterior</Button>
        <Button disabled={page === pageCount} onClick={() => onPage(page + 1)} variant="outline">Próxima</Button>
      </div>
    </>
  );
}

export type CollectionsLabProps = {
  simulateRefresh?: (signal: AbortSignal) => Promise<void>;
};

export function CollectionsLab({ simulateRefresh = simulateLocalRefresh }: CollectionsLabProps = {}) {
  const [params, setParams] = useSearchParams();
  const query = useMemo(() => readQuery(params), [params]);
  const collection = useMemo(() => readFixturePage(query), [query]);
  const headerId = useId();
  const activeRefresh = useRef<AbortController | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshFailure, setRefreshFailure] = useState(false);
  const [sortId, direction] = query.sort.split(".");
  const manualState: DataTableState = {
    globalFilter: query.q,
    pagination: { pageIndex: collection.page - 1, pageSize: query.size },
    sorting: sortId ? [{ id: sortId, desc: direction === "desc" }] : []
  };

  useEffect(() => () => {
    const request = activeRefresh.current;
    activeRefresh.current = null;
    request?.abort();
  }, []);

  function changeQuery(changes: Partial<CollectionQuery>) {
    const next = writeQuery(params, { ...query, ...changes });
    if (next.toString() !== params.toString()) setParams(next);
  }

  function changeTable(state: DataTableState) {
    const sort = state.sorting[0];
    const sortDirection = sort?.desc ? "desc" : "asc";
    const sortKey = sort?.id === "title" || sort?.id === "priority" ? sort.id : undefined;

    changeQuery({
      q: state.globalFilter,
      page: state.pagination.pageIndex + 1,
      size: state.pagination.pageSize,
      sort: sortKey ? sortKey + "." + sortDirection as CollectionQuery["sort"] : ""
    });
  }

  async function refresh() {
    if (activeRefresh.current) return;
    const request = new AbortController();
    activeRefresh.current = request;
    setRefreshFailure(false);
    setRefreshing(true);

    try {
      await simulateRefresh(request.signal);
    } catch {
      if (activeRefresh.current === request) setRefreshFailure(true);
    } finally {
      if (activeRefresh.current === request) {
        activeRefresh.current = null;
        setRefreshing(false);
      }
    }
  }

  return (
    <div className="grid min-w-0 gap-6">
      <section aria-labelledby={headerId} className="grid min-w-0 gap-4">
        <PageHeader
          actions={(
            <Button
              className="h-auto min-h-11 max-w-full whitespace-normal py-2"
              aria-disabled={refreshing || undefined}
              onClick={() => { void refresh(); }}
              variant="outline"
            >
              Atualizar registros
            </Button>
          )}
          description="Uma página de dados por vez, com busca pelo índice de amostra e filtros compartilháveis pela URL."
          headingLevel={2}
          title={<span id={headerId}>Coleções operacionais</span>}
        />
        <CollectionControls query={query} totalRows={collection.totalRows} onChange={changeQuery} />
        {refreshing && query.view === "cards" ? <p className="text-sm text-[var(--ui-text-muted)]" role="status">Atualizando registros…</p> : null}
        {refreshFailure ? (
          <ErrorState title="Falha simulada na atualização." description="Os registros da página continuam disponíveis." />
        ) : null}
        {query.view === "table" ? (
          <DataTable
            columns={columns}
            data={collection.rows}
            emptyDescription="Altere a busca ou o status dos registros."
            emptyTitle="Nenhum registro para os filtros aplicados"
            getRowId={(record) => record.id}
            manual={{ state: manualState, onStateChange: changeTable, totalRows: collection.totalRows }}
            pageSizeOptions={pageSizes}
            refreshing={refreshing}
            showToolbar={false}
            tableLabel="Registros por página"
          />
        ) : (
          <CollectionCards
            onPage={(page) => changeQuery({ page })}
            page={collection.page}
            pageCount={collection.pageCount}
            rows={collection.rows}
          />
        )}
      </section>
      <InboxRecipe selectClassName={collectionSelectClass} />
    </div>
  );
}

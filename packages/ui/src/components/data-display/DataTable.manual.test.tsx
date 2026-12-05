import type { ColumnDef } from "@tanstack/react-table";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { DataTable, type DataTableProps, type DataTableState, type ManualDataTableProps } from "./DataTable";

const rows = [{ id: "b", name: "Beta" }, { id: "a", name: "Alfa" }];
type Row = typeof rows[number];
const columns: ColumnDef<Row>[] = [{ accessorKey: "name", header: "Nome" }];
const getRowId = (row: Row) => row.id;

const state: DataTableState = {
  pagination: { pageIndex: 2, pageSize: 2 },
  sorting: [{ id: "name", desc: false }],
  globalFilter: ""
};

describe("DataTable manual", () => {
  it("preserva a inferência legada e exige identidade e paginação no overload manual", () => {
    const legacyProps = { columns, data: rows, tableLabel: "Consulta" };
    const manual = { state, onStateChange: vi.fn() };
    expectTypeOf<ComponentProps<typeof DataTable<Row>>>().toEqualTypeOf<DataTableProps<Row>>();
    expectTypeOf(DataTable<Row>).toBeCallableWith(legacyProps);
    expectTypeOf(DataTable<Row>).toBeCallableWith({
      ...legacyProps, getRowId, manual: { ...manual, hasNext: false }
    } satisfies ManualDataTableProps<Row>);
    // @ts-expect-error O modo manual exige um identificador estável por linha.
    expectTypeOf(DataTable<Row>).toBeCallableWith({ ...legacyProps, manual: { ...manual, totalRows: 2 } });
    // @ts-expect-error O modo manual exige totalRows ou hasNext.
    expectTypeOf(DataTable<Row>).toBeCallableWith({ ...legacyProps, getRowId, manual });
  });

  it("exibe a página na ordem do adapter sem aplicar filtros, sort ou paginação locais", () => {
    render(
      <DataTable
        columns={columns}
        data={rows}
        getRowId={getRowId}
        manual={{ state: { ...state, globalFilter: "termo remoto" }, onStateChange: vi.fn(), totalRows: 21 }}
        renderRowActions={(row) => <button>{row.id}</button>}
        tableLabel="Consulta controlada"
      />
    );

    expect(screen.getByRole("searchbox", { name: "Filtrar tabela" })).toHaveValue("termo remoto");
    expect(screen.getByText("21 registros")).toBeInTheDocument();
    expect(screen.getByText("Pagina 3 de 11")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Linhas por pagina" })).toHaveValue("2");
    const bodyRows = within(screen.getAllByRole("rowgroup")[1]).getAllByRole("row");
    expect(bodyRows).toHaveLength(2);
    expect(within(bodyRows[0]).getByRole("cell", { name: "Beta" })).toBeInTheDocument();
    expect(within(bodyRows[0]).getByRole("button", { name: "b" })).toBeInTheDocument();
    expect(within(bodyRows[1]).getByRole("cell", { name: "Alfa" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Nome" })).toHaveAttribute("aria-sort", "ascending");
  });

  it("emite uma única mudança com reset de página ao filtrar, ordenar ou trocar o tamanho", async () => {
    const user = userEvent.setup();
    const onStateChange = vi.fn();
    render(
      <DataTable columns={columns} data={rows} getRowId={getRowId} tableLabel="Consulta"
        manual={{ state, onStateChange, totalRows: 21 }}
        pageSizeOptions={[2, 5]} />
    );

    await user.type(screen.getByRole("searchbox", { name: "Filtrar tabela" }), "Z");
    expect(onStateChange).toHaveBeenCalledExactlyOnceWith({
      ...state,
      globalFilter: "Z",
      pagination: { pageIndex: 0, pageSize: 2 }
    });
    onStateChange.mockClear();

    await user.click(screen.getByRole("button", { name: "Nome" }));
    expect(onStateChange).toHaveBeenCalledExactlyOnceWith({
      ...state,
      sorting: [{ id: "name", desc: true }],
      pagination: { pageIndex: 0, pageSize: 2 }
    });
    onStateChange.mockClear();

    await user.selectOptions(screen.getByRole("combobox", { name: "Linhas por pagina" }), "5");
    expect(onStateChange).toHaveBeenCalledExactlyOnceWith({
      ...state,
      pagination: { pageIndex: 0, pageSize: 5 }
    });
  });

  it("usa hasNext do adapter e não inventa total quando este é desconhecido", async () => {
    const user = userEvent.setup();
    const onStateChange = vi.fn();
    const renderTable = (hasNext: boolean, refreshing = false) => (
      <DataTable columns={columns} data={rows} getRowId={getRowId} tableLabel="Consulta"
        manual={{ state, hasNext, onStateChange }}
        refreshing={refreshing}
        renderRowActions={(row) => <button>Abrir {row.original.name}</button>}
      />
    );
    const { rerender } = render(renderTable(false));

    expect(screen.getByText("Pagina 3")).toBeInTheDocument();
    expect(screen.queryByText(/2 registros/)).not.toBeInTheDocument();
    const next = screen.getByRole("button", { name: "Proxima pagina" });
    expect(next).toBeDisabled();
    const rowAction = screen.getByRole("button", { name: "Abrir Beta" });
    rowAction.focus();

    rerender(renderTable(true, true));

    expect(screen.getByRole("table", { name: "Consulta" })).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Abrir Beta" })).toBe(rowAction);
    expect(rowAction).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("Atualizando registros");
    expect(next).toBeEnabled();
    await user.click(next);
    expect(onStateChange).toHaveBeenCalledExactlyOnceWith({ ...state, pagination: { pageIndex: 3, pageSize: 2 } });
  });

  it("aceita toolbar externa sem repetir a busca interna", () => {
    render(
      <DataTable columns={columns} data={rows} getRowId={getRowId} showToolbar={false}
        manual={{ state, totalRows: 21, onStateChange: vi.fn() }} tableLabel="Consulta" />
    );

    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Consulta" })).toBeInTheDocument();
  });

  it("expõe uma região de rolagem horizontal focável dentro da tabela", async () => {
    const user = userEvent.setup();
    render(<DataTable columns={columns} data={rows} showToolbar={false} tableLabel="Consulta" />);
    const viewport = screen.getByRole("region", { name: "Rolagem horizontal da tabela Consulta" });

    await user.tab();
    expect(viewport).toHaveFocus();
    expect(within(viewport).getByRole("table", { name: "Consulta" })).toBeInTheDocument();
  });
});

import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ThemeScope } from "../components/theme/ThemeScope";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../components/ui/dialog";
import { Kanban, SortableList, type KanbanCard, type KanbanColumn, type KanbanMoveIntent } from "./index";

const items = [{ id: "a", label: "Alfa" }, { id: "b", label: "Beta" }, { id: "c", label: "Gama", disabled: true }];
const columns: KanbanColumn<KanbanCard>[] = [
  { id: "todo", label: "A fazer", cards: items },
  { id: "done", label: "Concluído", cards: [] },
  { id: "closed", label: "Fechado", disabled: true, cards: [] }
];

function visibleOrder() {
  return within(screen.getByRole("list", { name: "Lista ordenável" })).getAllByRole("listitem")
    .map((item) => within(item).getByRole("heading").textContent);
}

function supplyDragGeometry(viewportHeight = 220) {
  return vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const item = this.dataset.uiOrderItem;
    if (item === "a" || item === "b" || item === "c") return new DOMRect(4, 10 + "abc".indexOf(item) * 64, 104, 56);
    const column = this.dataset.uiKanbanColumn;
    if (column) return new DOMRect(["todo", "done", "closed", "published"].indexOf(column) * 128, 4, 114, viewportHeight);
    return new DOMRect(0, 0, 380, 250);
  });
}

function moveAndDropBeforePaint(handle: HTMLElement, arrow: "ArrowRight" | "ArrowDown", steps: number) {
  act(() => {
    for (let step = 0; step < steps; step += 1) fireEvent.keyDown(handle, { code: arrow, key: arrow });
    fireEvent.keyDown(handle, { code: "Space", key: " " });
  });
}

describe("Kanban controlado", () => {
  it("emite uma intenção pelo controle alternativo e aguarda as colunas canônicas", async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    render(<StrictMode><Kanban columns={columns} renderCard={(item) => <h3>{item.label}</h3>} onMove={onMove} /></StrictMode>);

    const move = screen.getByRole("combobox", { name: "Mover Alfa" });
    expect(within(move).getByRole("option", { name: "Fechado" })).toBeDisabled();
    await user.selectOptions(move, within(move).getByRole("option", { name: "Concluído" }));

    expect(onMove).toHaveBeenCalledExactlyOnceWith({
      cardId: "a", from: { columnId: "todo", index: 0 }, to: { columnId: "done", index: 0 }
    });
    expect(within(screen.getByRole("region", { name: "A fazer" })).getByRole("heading", { name: "Alfa" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Mover Gama" })).toBeDisabled();
  });

  it("restaura o foco ao controle do cartão que mudou de coluna após confirmação", async () => {
    const user = userEvent.setup();
    const onMove = vi.fn();
    function ControlledBoard() {
      const [current, setCurrent] = useState(columns);
      const move = (intent: KanbanMoveIntent) => {
        onMove(intent);
        setCurrent([
          { ...columns[0], cards: items.slice(1) },
          { ...columns[1], cards: [items[0]] }, columns[2]
        ]);
      };
      return <Kanban columns={current} renderCard={(item) => <h3>{item.label}</h3>} onMove={move} />;
    }

    render(<ControlledBoard />);
    await user.tab();
    const control = screen.getByRole("combobox", { name: "Mover Alfa" });
    control.focus();
    await user.selectOptions(control, within(control).getByRole("option", { name: "Concluído" }));
    const target = within(screen.getByRole("region", { name: "Concluído" }));
    expect(target.getByRole("combobox", { name: "Mover Alfa" })).toHaveFocus();
    expect(onMove).toHaveBeenCalledTimes(1);
  });

  it("restaura o controle do cartão quando o consumidor desfaz um movimento otimista", async () => {
    const user = userEvent.setup();
    const preview = [
      { ...columns[0], cards: items.slice(1) },
      { ...columns[1], cards: [items[0]] }, columns[2]
    ];
    const table = (lanes: typeof columns, pending: boolean, rejected?: string) => (
      <Kanban columns={lanes} onMove={() => {}} pending={pending} rejected={rejected} renderCard={(item) => <h3>{item.label}</h3>} />
    );
    const { rerender } = render(table(columns, false));
    const control = screen.getByRole("combobox", { name: "Mover Alfa" });
    control.focus();
    await user.selectOptions(control, within(control).getByRole("option", { name: "Concluído" }));
    rerender(table(preview, true));
    expect(within(screen.getByRole("region", { name: "Concluído" })).getByRole("combobox", { name: "Mover Alfa" })).toHaveFocus();

    rerender(table(columns, false, "O quadro mudou durante a confirmação"));
    expect(screen.getByRole("alert")).toHaveTextContent("O quadro mudou durante a confirmação");
    expect(within(screen.getByRole("region", { name: "A fazer" })).getByRole("combobox", { name: "Mover Alfa" })).toHaveFocus();
  });

  it("arrasta pelo teclado, monta o ghost inerte no host e emite uma intenção entre colunas", async () => {
    const geometry = supplyDragGeometry();
    try {
      const user = userEvent.setup();
      const onMove = vi.fn();
      const { container } = render(
        <ThemeScope theme="dark">
          <div data-clipped-ancestor="">
            <Kanban columns={columns} onMove={onMove} renderCard={(item) => <button>{item.label}</button>} />
          </div>
        </ThemeScope>
      );
      const handle = screen.getByRole("button", { name: "Arrastar Alfa" });
      handle.focus();
      await user.keyboard("[Space]");
      const host = container.querySelector("[data-ui-portal-host]");
      const ghost = host?.querySelector("[data-ui-drag-overlay]");
      expect(ghost).toHaveAttribute("inert");
      expect(ghost).toHaveAttribute("aria-hidden", "true");
      expect(screen.getAllByRole("button", { name: "Alfa" })).toHaveLength(1);
      expect(container.querySelector("[data-clipped-ancestor] [data-ui-drag-overlay]")).toBeNull();
      await user.keyboard("{ArrowRight}");
      expect(screen.getByRole("status")).toHaveTextContent("Destino: Concluído");
      await user.keyboard("[Space]");
      expect(onMove).toHaveBeenCalledExactlyOnceWith({
        cardId: "a", from: { columnId: "todo", index: 0 }, to: { columnId: "done", index: 0 }
      });
      expect(host?.querySelector("[data-ui-drag-overlay]")).toBeNull();
      expect(handle).toHaveFocus();
    } finally {
      geometry.mockRestore();
    }
  });

  it("aguarda um host explícito inicialmente nulo sem montar o ghost no body ou no escopo", async () => {
    const geometry = supplyDragGeometry();
    const explicit = document.createElement("div");
    document.body.append(explicit);
    try {
      const user = userEvent.setup();
      const onMove = vi.fn();
      const board = (portalContainer: HTMLElement | null) => (
        <ThemeScope theme="dark">
          <Kanban columns={columns} onMove={onMove} portalContainer={portalContainer} renderCard={(item) => <h3>{item.label}</h3>} />
        </ThemeScope>
      );
      const { rerender } = render(board(null));
      screen.getByRole("button", { name: "Arrastar Alfa" }).focus();
      await user.keyboard("[Space]");
      expect(screen.getByRole("status")).toHaveTextContent("Alfa");
      expect(document.body.querySelector("[data-ui-drag-overlay]")).toBeNull();

      rerender(board(explicit));
      expect(explicit.querySelector("[data-ui-drag-overlay]")).toBeInTheDocument();
      expect(document.querySelector("[data-ui-portal-host] [data-ui-drag-overlay]")).toBeNull();
      await user.keyboard("{Escape}");
      expect(onMove).not.toHaveBeenCalled();
    } finally {
      explicit.remove();
      geometry.mockRestore();
    }
  });

  it("Tab e Escape cancelam o arraste sem emitir a posição candidata", async () => {
    const geometry = supplyDragGeometry();
    try {
      const user = userEvent.setup();
      const onMove = vi.fn();
      render(<Kanban columns={columns} onMove={onMove} renderCard={(item) => <h3>{item.label}</h3>} />);
      const handle = screen.getByRole("button", { name: "Arrastar Alfa" });
      for (const key of ["{Tab}", "{Escape}"]) {
        handle.focus();
        await user.keyboard("[Space]{ArrowRight}");
        expect(screen.getByRole("status")).toHaveTextContent("Destino: Concluído");
        await user.keyboard(key);
        expect(document.querySelector("[data-ui-drag-overlay]")).toBeNull();
        expect(onMove).not.toHaveBeenCalled();
      }
    } finally {
      geometry.mockRestore();
    }
  });

  it.each([[1, "done"], [2, "published"]] as const)("confirma %i passo(s) de teclado antes de pintar o destino", async (steps, columnId) => {
    const geometry = supplyDragGeometry();
    try {
      const user = userEvent.setup();
      const onMove = vi.fn();
      const lanes = [...columns, { id: "published", label: "Publicado", cards: [] }];
      render(<Kanban columns={lanes} onMove={onMove} renderCard={(item) => <h3>{item.label}</h3>} />);
      const handle = screen.getByRole("button", { name: "Arrastar Alfa" });
      handle.focus();
      await user.keyboard("[Space]");
      expect(document.querySelector("[data-ui-drag-overlay]")).toBeInTheDocument();

      moveAndDropBeforePaint(handle, "ArrowRight", steps);

      expect(onMove).toHaveBeenCalledExactlyOnceWith({ cardId: "a", from: { columnId: "todo", index: 0 }, to: { columnId, index: 0 } });
    } finally {
      geometry.mockRestore();
    }
  });

  it("revalida o destino de teclado e limpa a escolha para o próximo gesto", async () => {
    const geometry = supplyDragGeometry();
    try {
      const user = userEvent.setup();
      const onMove = vi.fn();
      const board = (lanes: typeof columns) => <Kanban columns={lanes} onMove={onMove} renderCard={(item) => <h3>{item.label}</h3>} />;
      const { rerender } = render(board(columns));
      const handle = screen.getByRole("button", { name: "Arrastar Alfa" });
      handle.focus();
      await user.keyboard("[Space]{ArrowRight}");
      expect(screen.getByRole("status")).toHaveTextContent("Destino: Concluído");

      rerender(board(columns.map((column) => column.id === "done" ? { ...column, disabled: true } : column)));
      await user.keyboard("[Space]");
      expect(onMove).not.toHaveBeenCalled();

      rerender(board(columns));
      handle.focus();
      await user.keyboard("[Space][Space]");
      expect(onMove).not.toHaveBeenCalled();
    } finally {
      geometry.mockRestore();
    }
  });

  it("permite que o modal aguarde Escape cancelar o gesto antes de fechar", async () => {
    const geometry = supplyDragGeometry();
    try {
      const user = userEvent.setup();
      const onMove = vi.fn();
      const onDraggingChange = vi.fn();
      function ModalBoard() {
        const [dragging, setDragging] = useState(false);
        return (
          <ThemeScope>
            <Dialog defaultOpen>
              <DialogContent onEscapeKeyDown={(event) => { if (dragging) event.preventDefault(); }}>
                <DialogTitle>Quadro no modal</DialogTitle>
                <DialogDescription>Organize os cartões neste quadro.</DialogDescription>
                <Kanban columns={columns} onMove={onMove} onDraggingChange={(active) => {
                  onDraggingChange(active);
                  setDragging(active);
                }} renderCard={(item) => <h3>{item.label}</h3>} />
              </DialogContent>
            </Dialog>
          </ThemeScope>
        );
      }
      render(<StrictMode><ModalBoard /></StrictMode>);
      screen.getByRole("button", { name: "Arrastar Alfa" }).focus();
      await user.keyboard("[Space]{ArrowRight}{Escape}");
      expect(screen.getByRole("dialog", { name: "Quadro no modal" })).toBeInTheDocument();
      expect(document.querySelector("[data-ui-drag-overlay]")).toBeNull();
      expect(onDraggingChange.mock.calls).toEqual([[true], [false]]);
      expect(onMove).not.toHaveBeenCalled();

      await user.keyboard("{Escape}");
      expect(screen.queryByRole("dialog", { name: "Quadro no modal" })).not.toBeInTheDocument();
    } finally {
      geometry.mockRestore();
    }
  });

  it("respeita a distância da alça e não move para região fora do quadro ou desativada", async () => {
    const geometry = supplyDragGeometry();
    try {
      const onMove = vi.fn();
      const { container } = render(<Kanban columns={columns} onMove={onMove} renderCard={(item) => <h3>{item.label}</h3>} />);
      const handle = screen.getByRole("button", { name: "Arrastar Alfa" });
      const mouse = { pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, clientY: 34 };
      for (const x of [272, 380, 50, 170]) {
        fireEvent.pointerDown(handle, { ...mouse, clientX: 20 });
        fireEvent.pointerMove(document, { ...mouse, clientX: 25 });
        expect(document.querySelector("[data-ui-drag-overlay]")).toBeNull();
        fireEvent.pointerMove(document, { ...mouse, clientX: 36 });
        expect(document.body.querySelector("[data-ui-drag-overlay]")).toBeInTheDocument();
        expect(container.querySelector("[data-ui-drag-overlay]")).toBeNull();
        fireEvent.pointerMove(document, { ...mouse, clientX: x });
        fireEvent.pointerUp(document, { ...mouse, clientX: x });
        expect(onMove).toHaveBeenCalledTimes(x === 170 ? 1 : 0);
        await waitFor(() => expect(document.querySelector("[data-ui-drag-overlay]")).toBeNull());
      }
      expect(onMove).toHaveBeenCalledWith({
        cardId: "a", from: { columnId: "todo", index: 0 }, to: { columnId: "done", index: 0 }
      });
    } finally {
      geometry.mockRestore();
    }
  });

  it("envia o índice final ao soltar no fim vazio da própria coluna", () => {
    const geometry = supplyDragGeometry();
    try {
      const onMove = vi.fn();
      render(<Kanban columns={columns} onMove={onMove} renderCard={(item) => <h3>{item.label}</h3>} />);
      const mouse = { pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, clientX: 20 };
      fireEvent.pointerDown(screen.getByRole("button", { name: "Arrastar Beta" }), { ...mouse, clientY: 96 });
      fireEvent.pointerMove(document, { ...mouse, clientY: 108 });
      fireEvent.pointerMove(document, { ...mouse, clientY: 214 });
      fireEvent.pointerUp(document, { ...mouse, clientY: 214 });
      expect(onMove).toHaveBeenCalledExactlyOnceWith({
        cardId: "b", from: { columnId: "todo", index: 1 }, to: { columnId: "todo", index: 2 }
      });
    } finally {
      geometry.mockRestore();
    }
  });

  it("não aceita como destino um cartão coberto pelo recorte de sua coluna", () => {
    const geometry = supplyDragGeometry(64);
    try {
      const onMove = vi.fn();
      render(<Kanban columns={columns} onMove={onMove} renderCard={(item) => <h3>{item.label}</h3>} />);
      const mouse = { pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, clientX: 20 };
      fireEvent.pointerDown(screen.getByRole("button", { name: "Arrastar Alfa" }), { ...mouse, clientY: 32 });
      fireEvent.pointerMove(document, { ...mouse, clientY: 48 });
      fireEvent.pointerMove(document, { ...mouse, clientY: 92 });
      fireEvent.pointerUp(document, { ...mouse, clientY: 92 });
      expect(onMove).not.toHaveBeenCalled();
    } finally {
      geometry.mockRestore();
    }
  });
});

describe("SortableList com confirmação", () => {
  it("aplica dois passos de teclado antes de pintar e mantém o drop como rascunho", async () => {
    const geometry = supplyDragGeometry();
    try {
      const user = userEvent.setup();
      const onReorder = vi.fn();
      render(<SortableList items={items.map((item) => ({ ...item, disabled: false }))} onReorder={onReorder} renderItem={(item) => <h3>{item.label}</h3>} />);
      const handle = screen.getByRole("button", { name: "Arrastar Alfa" });
      handle.focus();
      await user.keyboard("[Space]");
      expect(document.querySelector("[data-ui-drag-overlay]")).toBeInTheDocument();

      moveAndDropBeforePaint(handle, "ArrowDown", 2);

      expect(visibleOrder()).toEqual(["Beta", "Gama", "Alfa"]);
      expect(onReorder).not.toHaveBeenCalled();
      await user.click(screen.getByRole("button", { name: "Confirmar" }));
      expect(onReorder).toHaveBeenCalledExactlyOnceWith({ previousIds: ["a", "b", "c"], orderedIds: ["b", "c", "a"] });
    } finally {
      geometry.mockRestore();
    }
  });
  it("reordena no teclado sem gravar o drop e notifica o fim de um gesto desmontado", async () => {
    const geometry = supplyDragGeometry();
    try {
      const user = userEvent.setup();
      const onDrag = vi.fn();
      const onReorder = vi.fn();
      const { unmount } = render(<StrictMode><SortableList items={items} onDraggingChange={onDrag} onReorder={onReorder} renderItem={(item) => <h3>{item.label}</h3>} /></StrictMode>);
      const handle = screen.getByRole("button", { name: "Arrastar Alfa" });
      handle.focus();
      await user.keyboard("[Space]{ArrowDown}[Space]");
      expect(visibleOrder()).toEqual(["Beta", "Alfa", "Gama"]);
      expect(onReorder).not.toHaveBeenCalled();
      await user.click(screen.getByRole("button", { name: "Confirmar" }));
      expect(onReorder).toHaveBeenCalledExactlyOnceWith({ previousIds: ["a", "b", "c"], orderedIds: ["b", "a", "c"] });

      handle.focus();
      await user.keyboard("[Space]");
      unmount();
      await user.keyboard("{Escape}");
      expect(onDrag.mock.calls).toEqual([[true], [false], [true], [false]]);
    } finally {
      geometry.mockRestore();
    }
  });
  it("edita o rascunho e confirma uma única intenção sem reaplicar a ordem canônica", async () => {
    const user = userEvent.setup();
    const onReorder = vi.fn();
    render(<StrictMode><SortableList items={items} renderItem={(item) => <h3>{item.label}</h3>} onReorder={onReorder} /></StrictMode>);

    await user.click(screen.getByRole("button", { name: "Descer Alfa" }));
    expect(visibleOrder()).toEqual(["Beta", "Alfa", "Gama"]);
    expect(onReorder).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Confirmar" }));

    expect(onReorder).toHaveBeenCalledExactlyOnceWith({ previousIds: ["a", "b", "c"], orderedIds: ["b", "a", "c"] });
    expect(visibleOrder()).toEqual(["Alfa", "Beta", "Gama"]);
  });

  it.each([{ blockedId: "a", position: "origem" }, { blockedId: "b", position: "destino" }])("descarta o rascunho quando o item de $position fica bloqueado", async ({ blockedId }) => {
    const user = userEvent.setup();
    const onReorder = vi.fn();
    const list = (current: typeof items) => <SortableList items={current} renderItem={(item) => <h3>{item.label}</h3>} onReorder={onReorder} />;
    const { rerender } = render(list(items));
    await user.click(screen.getByRole("button", { name: "Descer Alfa" }));
    expect(visibleOrder()).toEqual(["Beta", "Alfa", "Gama"]);

    rerender(list(items.map((item) => item.id === blockedId ? { ...item, disabled: true } : item)));
    const confirm = screen.getByRole("button", { name: "Confirmar" });
    await user.click(confirm);

    expect(onReorder).not.toHaveBeenCalled();
    expect(confirm).toBeDisabled();
    expect(visibleOrder()).toEqual(["Alfa", "Beta", "Gama"]);

    rerender(list(items));
    expect(confirm).toBeDisabled();
    expect(visibleOrder()).toEqual(["Alfa", "Beta", "Gama"]);

    await user.click(screen.getByRole("button", { name: "Descer Alfa" }));
    await user.click(confirm);
    expect(onReorder).toHaveBeenCalledExactlyOnceWith({ previousIds: ["a", "b", "c"], orderedIds: ["b", "a", "c"] });
  });

  it("revalida também os participantes de movimentos anteriores do rascunho", async () => {
    const user = userEvent.setup();
    const onReorder = vi.fn();
    const currentItems = [items[0], items[1], { ...items[2], disabled: false }, { id: "d", label: "Delta" }];
    const list = (current: typeof currentItems) => <SortableList items={current} renderItem={(item) => <h3>{item.label}</h3>} onReorder={onReorder} />;
    const { rerender } = render(list(currentItems));
    await user.click(screen.getByRole("button", { name: "Descer Alfa" }));
    await user.click(screen.getByRole("button", { name: "Descer Gama" }));
    expect(visibleOrder()).toEqual(["Beta", "Alfa", "Delta", "Gama"]);

    rerender(list(currentItems.map((item) => ({ ...item, disabled: false }))));
    expect(screen.getByRole("button", { name: "Confirmar" })).toBeEnabled();
    expect(visibleOrder()).toEqual(["Beta", "Alfa", "Delta", "Gama"]);

    rerender(list(currentItems.map((item) => item.id === "b" ? { ...item, disabled: true } : item)));
    expect(screen.getByRole("button", { name: "Confirmar" })).toBeDisabled();
    expect(visibleOrder()).toEqual(["Alfa", "Beta", "Gama", "Delta"]);
    expect(onReorder).not.toHaveBeenCalled();
  });

  it("descarta o rascunho no Escape e no Cancelar sem enviar intenção", async () => {
    const user = userEvent.setup();
    const onReorder = vi.fn();
    render(<SortableList items={items} renderItem={(item) => <h3>{item.label}</h3>} onReorder={onReorder} />);

    expect(screen.getByRole("button", { name: "Subir Gama" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Descer Alfa" }));
    await user.keyboard("{Escape}");
    expect(visibleOrder()).toEqual(["Alfa", "Beta", "Gama"]);

    await user.click(screen.getByRole("button", { name: "Descer Alfa" }));
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(visibleOrder()).toEqual(["Alfa", "Beta", "Gama"]);
    expect(onReorder).not.toHaveBeenCalled();
  });

  it("mantém o rascunho pendente sem duplicar o comando e restaura a ordem ao rejeitar", async () => {
    const user = userEvent.setup();
    let rejectRequest: (reason: Error) => void = () => {};
    const onReorder = vi.fn(() => new Promise<void>((_, reject) => { rejectRequest = reject; }));
    render(<SortableList items={items} renderItem={(item) => <h3>{item.label}</h3>} onReorder={onReorder} />);

    await user.click(screen.getByRole("button", { name: "Descer Alfa" }));
    const confirm = screen.getByRole("button", { name: "Confirmar" });
    await user.dblClick(confirm);
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(visibleOrder()).toEqual(["Beta", "Alfa", "Gama"]);
    expect(screen.getByText("Confirmando ordem")).toHaveAttribute("role", "status");

    await act(async () => rejectRequest(new Error("Conflito")));
    expect(visibleOrder()).toEqual(["Alfa", "Beta", "Gama"]);
    expect(screen.getByRole("alert")).toHaveTextContent("Não foi possível confirmar a ordem");
  });
});

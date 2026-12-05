import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { KanbanLab } from "./KanbanLab";

// The Testing Library async wrapper waits on its own timer. Interactions
// driven by userEvent run outside the simulated decision clock.
function selectWorkDestination(move: HTMLElement) {
  const option = within(move).getByRole<HTMLOptionElement>("option", { name: "Em curso" });
  move.focus();
  fireEvent.change(move, { target: { value: option.value } });
}

async function resolveLocalDecision() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(650);
  });
}

describe("laboratório de quadro e ordenação", () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("emite uma intenção válida e mostra o mesmo quadro no diálogo depois do aceite local", async () => {
    const user = userEvent.setup();
    const onMoveIntent = vi.fn();
    render(<KanbanLab onMoveIntent={onMoveIntent} />);

    const board = within(screen.getByRole("region", { name: "Quadro no workspace" }));
    const from = within(board.getByRole("region", { name: "Preparar" }));
    const move = from.getByRole("combobox", { name: "Mover Plano de amostra" });

    expect(within(move).getByRole("option", { name: "Arquivo bloqueado" })).toBeDisabled();
    vi.useFakeTimers();
    selectWorkDestination(move);
    expect(board.getByText("Aguardando decisão local…")).toBeVisible();
    expect(onMoveIntent).toHaveBeenCalledTimes(1);
    expect(onMoveIntent.mock.calls[0][0]).toMatchObject({
      cardId: "plano",
      from: { columnId: "prepare", index: 0 },
      to: { columnId: "work" }
    });
    await resolveLocalDecision();
    expect(board.getByText("Movimento aceito na simulação.")).toBeVisible();
    expect(within(board.getByRole("region", { name: "Em curso" })).getByText("Plano de amostra")).toBeVisible();

    vi.useRealTimers();
    await user.click(screen.getByRole("button", { name: "Abrir quadro no diálogo" }));
    const dialog = within(screen.getByRole("dialog", { name: "Quadro no diálogo" }));
    expect(within(dialog.getByRole("region", { name: "Em curso" })).getByText("Plano de amostra")).toBeVisible();
    expect(onMoveIntent).toHaveBeenCalledTimes(1);
  });

  it("restaura a posição original quando o simulador rejeita a intenção", async () => {
    const user = userEvent.setup();
    const onMoveIntent = vi.fn();
    render(<KanbanLab onMoveIntent={onMoveIntent} />);

    await user.click(screen.getByRole("button", { name: "Abrir quadro no diálogo" }));
    const dialog = within(screen.getByRole("dialog", { name: "Quadro no diálogo" }));
    await user.click(dialog.getByRole("checkbox", { name: "Rejeitar próximo movimento" }));
    const prepare = within(dialog.getByRole("region", { name: "Preparar" }));
    const move = prepare.getByRole("combobox", { name: "Mover Plano de amostra" });
    vi.useFakeTimers();
    selectWorkDestination(move);

    expect(dialog.getByText("Aguardando decisão local…")).toBeVisible();
    const work = within(dialog.getByRole("region", { name: "Em curso" }));
    expect(work.getByText("Plano de amostra")).toBeVisible();
    await resolveLocalDecision();
    expect(dialog.getByText("Movimento rejeitado na simulação. Posição original restaurada.")).toBeVisible();
    expect(prepare.getByText("Plano de amostra")).toBeVisible();
    expect(prepare.getByRole("combobox", { name: "Mover Plano de amostra" })).toHaveFocus();
    expect(work.queryByText("Plano de amostra")).not.toBeInTheDocument();
    expect(onMoveIntent).toHaveBeenCalledTimes(1);
  });

  it("descarta ordem de rascunho sem callback e emite uma intenção só ao confirmar", async () => {
    const user = userEvent.setup();
    const onReorderIntent = vi.fn();
    render(<KanbanLab onReorderIntent={onReorderIntent} />);

    await user.click(screen.getByRole("tab", { name: "Ordenação" }));
    const panel = within(screen.getByRole("tabpanel", { name: "Ordenação" }));

    await user.click(panel.getByRole("button", { name: "Descer Resumo neutro" }));
    expect(onReorderIntent).not.toHaveBeenCalled();
    await user.click(panel.getByRole("button", { name: "Descartar ordem" }));
    expect(onReorderIntent).not.toHaveBeenCalled();

    await user.click(panel.getByRole("button", { name: "Descer Resumo neutro" }));
    const confirm = panel.getByRole("button", { name: "Confirmar ordem" });
    vi.useFakeTimers();
    fireEvent.click(confirm);
    expect(onReorderIntent).toHaveBeenCalledTimes(1);
    expect(onReorderIntent.mock.calls[0][0]).toEqual({
      previousIds: ["brief", "collect", "presentation", "library"],
      orderedIds: ["collect", "brief", "presentation", "library"]
    });

    expect(panel.getByText("Aguardando decisão local…")).toBeVisible();
    await resolveLocalDecision();
    expect(panel.getByText("Ordem aceita na simulação.")).toBeVisible();
    expect(confirm).toBeDisabled();
    expect(onReorderIntent).toHaveBeenCalledTimes(1);
  });
});

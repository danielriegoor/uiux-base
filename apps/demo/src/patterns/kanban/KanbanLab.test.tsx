import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { KanbanLab } from "./KanbanLab";

describe("laboratório de quadro e ordenação", () => {
  it("emite uma intenção válida e mostra o mesmo quadro no diálogo depois do aceite local", async () => {
    const user = userEvent.setup();
    const onMoveIntent = vi.fn();
    render(<KanbanLab onMoveIntent={onMoveIntent} />);

    const board = within(screen.getByRole("region", { name: "Quadro no workspace" }));
    const from = within(board.getByRole("region", { name: "Preparar" }));
    const move = from.getByRole("combobox", { name: "Mover Plano de amostra" });

    expect(within(move).getByRole("option", { name: "Arquivo bloqueado" })).toBeDisabled();
    await user.selectOptions(move, within(move).getByRole("option", { name: "Em curso" }));
    expect(await board.findByText("Aguardando decisão local…")).toBeVisible();
    expect(onMoveIntent).toHaveBeenCalledTimes(1);
    expect(onMoveIntent.mock.calls[0][0]).toMatchObject({
      cardId: "plano",
      from: { columnId: "prepare", index: 0 },
      to: { columnId: "work" }
    });
    expect(await board.findByText("Movimento aceito na simulação.", {}, { timeout: 2500 })).toBeVisible();
    expect(within(board.getByRole("region", { name: "Em curso" })).getByText("Plano de amostra")).toBeVisible();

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
    await user.selectOptions(move, within(move).getByRole("option", { name: "Em curso" }));

    expect(await dialog.findByText("Aguardando decisão local…")).toBeVisible();
    const work = within(dialog.getByRole("region", { name: "Em curso" }));
    expect(work.getByText("Plano de amostra")).toBeVisible();
    expect(await dialog.findByText("Movimento rejeitado na simulação. Posição original restaurada.", {}, { timeout: 2500 })).toBeVisible();
    expect(prepare.getByText("Plano de amostra")).toBeVisible();
    await waitFor(() => { expect(prepare.getByRole("combobox", { name: "Mover Plano de amostra" })).toHaveFocus(); });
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
    await user.click(confirm);
    expect(onReorderIntent).toHaveBeenCalledTimes(1);
    expect(onReorderIntent.mock.calls[0][0]).toEqual({
      previousIds: ["brief", "collect", "presentation", "library"],
      orderedIds: ["collect", "brief", "presentation", "library"]
    });

    expect(await panel.findByText("Ordem aceita na simulação.", {}, { timeout: 2500 })).toBeVisible();
    await waitFor(() => { expect(confirm).toBeDisabled(); });
    expect(onReorderIntent).toHaveBeenCalledTimes(1);
  });
});

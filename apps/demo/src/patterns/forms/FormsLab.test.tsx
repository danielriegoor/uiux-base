import axe from "axe-core";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FormsLab } from "./FormsLab";

function renderLab(props: React.ComponentProps<typeof FormsLab> = {}) {
  return render(<main><FormsLab {...props} /></main>);
}

const originalScrollIntoView = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollIntoView");

beforeEach(() => {
  if (!originalScrollIntoView) {
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: vi.fn() });
  }
});

afterEach(() => {
  if (!originalScrollIntoView) Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
});

describe("laboratório de formulários e overlays", () => {
  it("associa os erros do formulário real e deixa revelar a senha sem enviar", async () => {
    const user = userEvent.setup();
    const simulateSave = vi.fn(async () => {});
    renderLab({ simulateSave });

    const form = screen.getByRole("form", { name: "Formulário de amostra" });
    const name = within(form).getByRole("textbox", { name: "Nome do registro" });
    const password = within(form).getByLabelText(/^Senha de amostra/);

    expect(within(form).getByRole("textbox", { name: "Origem" })).toBeDisabled();
    expect(password).toHaveAccessibleName("Senha de amostra");
    expect(password).toHaveAttribute("autocomplete", "new-password");
    await user.click(within(form).getByRole("button", { name: "Salvar amostra" }));

    expect(await screen.findByText("Informe um nome para a amostra.")).toBeVisible();
    expect(name).toHaveAccessibleDescription("Use um nome fictício. Informe um nome para a amostra.");
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(password).toHaveAccessibleDescription("Use apenas um valor de teste. Informe um valor para experimentar o campo.");
    expect(password).toHaveAttribute("aria-invalid", "true");
    expect(name).toHaveFocus();

    await user.type(password, "exemplo");
    await user.click(within(form).getByRole("button", { name: "Mostrar senha de amostra" }));
    expect(password).toHaveAttribute("type", "text");
    expect(password).toHaveValue("exemplo");
    await user.click(within(form).getByRole("button", { name: "Ocultar senha de amostra" }));
    expect(password).toHaveAttribute("type", "password");
    expect(simulateSave).not.toHaveBeenCalled();
  });

  it("cancela um envio pendente, ignora o resultado antigo e aceita nova tentativa", async () => {
    const user = userEvent.setup();
    let finishOldSave: (() => void) | undefined;
    const simulateSave = vi.fn<(signal: AbortSignal) => Promise<void>>()
      .mockImplementationOnce(() => new Promise((resolve) => { finishOldSave = resolve; }))
      .mockResolvedValueOnce(undefined);

    renderLab({ simulateSave });

    const form = screen.getByRole("form", { name: "Formulário de amostra" });
    const name = within(form).getByRole("textbox", { name: "Nome do registro" });
    const password = within(form).getByLabelText(/^Senha de amostra/);
    await user.type(name, "Amostra de catálogo");
    await user.type(password, "exemplo");
    await user.click(within(form).getByRole("button", { name: "Salvar amostra" }));

    expect(await screen.findByText("Executando a simulação…")).toBeVisible();
    expect(within(form).getByRole("button", { name: "Salvando..." })).toBeDisabled();
    expect(name).toBeDisabled();
    expect(password).toBeDisabled();
    const cancel = within(form).getByRole("button", { name: "Interromper simulação" });
    await user.click(cancel);
    expect(simulateSave).toHaveBeenCalledTimes(1);
    expect(simulateSave.mock.calls[0][0].aborted).toBe(true);
    expect(await screen.findByText("Simulação interrompida. Campos preservados.")).toBeVisible();
    expect(name).toHaveValue("Amostra de catálogo");
    expect(password).toHaveValue("exemplo");
    expect(name).toBeEnabled();
    expect(password).toBeEnabled();
    expect(cancel).toHaveFocus();

    await act(async () => { finishOldSave?.(); });
    expect(screen.queryByText("Simulação concluída.")).not.toBeInTheDocument();

    await user.click(within(form).getByRole("button", { name: "Salvar amostra" }));
    expect(await screen.findByText("Simulação concluída.")).toBeVisible();
    expect(simulateSave).toHaveBeenCalledTimes(2);
    expect(password).toHaveValue("");
  });

  it("fecha apenas a camada ativa e restaura o foco de Select, Menu e diálogo interno", async () => {
    const user = userEvent.setup();
    renderLab();

    const outerTrigger = screen.getByRole("button", { name: "Abrir laboratório de overlays" });
    await user.click(outerTrigger);
    const outerDialog = screen.getByRole("dialog", { name: "Laboratório de overlays" });

    const select = within(outerDialog).getByRole("combobox", { name: "Categoria de amostra" });
    select.focus();
    await user.keyboard(" ");
    expect(await screen.findByRole("option", { name: "Revisão" })).toBeVisible();
    await user.keyboard("{Escape}");
    await waitFor(() => { expect(select).toHaveFocus(); });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(outerDialog).toBeVisible();

    const menu = within(outerDialog).getByRole("button", { name: "Mais opções do diálogo" });
    menu.focus();
    await user.keyboard("{Enter}");
    expect(await screen.findByRole("menuitem", { name: "Revisar seleção" })).toBeVisible();
    await user.keyboard("{Escape}");
    await waitFor(() => { expect(menu).toHaveFocus(); });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(outerDialog).toBeVisible();

    const innerTrigger = within(outerDialog).getByRole("button", { name: "Abrir diálogo interno" });
    await user.click(innerTrigger);
    expect(await screen.findByRole("dialog", { name: "Confirmação de amostra" })).toBeVisible();
    await user.keyboard("{Escape}");
    await waitFor(() => { expect(innerTrigger).toHaveFocus(); });
    expect(outerDialog).toBeVisible();

    await user.keyboard("{Escape}");
    await waitFor(() => { expect(outerTrigger).toHaveFocus(); });
    expect(outerDialog).not.toBeInTheDocument();
  });

  it("restaura foco para um destino lógico quando o gatilho foi removido", async () => {
    const user = userEvent.setup();
    renderLab();

    const trigger = screen.getByRole("button", { name: "Abrir laboratório de overlays" });
    const fallback = screen.getByRole("button", { name: "Voltar ao formulário" });
    await user.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Laboratório de overlays" });
    await user.click(within(dialog).getByRole("button", { name: "Remover gatilho externo" }));

    expect(trigger).not.toBeInTheDocument();
    expect(dialog).toBeVisible();
    await user.keyboard("{Escape}");
    await waitFor(() => { expect(fallback).toHaveFocus(); });
    expect(dialog).not.toBeInTheDocument();
  });

  it("expõe a ajuda por teclado e não perde o foco ao fechar o tooltip", async () => {
    const user = userEvent.setup();
    renderLab();

    await user.click(screen.getByRole("button", { name: "Abrir laboratório de overlays" }));
    const dialog = screen.getByRole("dialog", { name: "Laboratório de overlays" });
    const help = within(dialog).getByRole("button", { name: "Ajuda sobre camadas" });
    act(() => { help.focus(); });

    expect(await screen.findByRole("tooltip")).toHaveTextContent("Escape fecha a camada que está no topo.");
    expect(help).toHaveAccessibleDescription("Escape fecha a camada que está no topo.");
    await user.keyboard("{Escape}");
    await waitFor(() => { expect(screen.queryByRole("tooltip")).not.toBeInTheDocument(); });
    expect(help).toHaveFocus();
    expect(dialog).toBeVisible();
  });

  it("não apresenta violações automatizadas no formulário e no diálogo representativos", async () => {
    const user = userEvent.setup();
    const { container } = renderLab();
    const options = {
      runOnly: { type: "tag" as const, values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
      rules: { "color-contrast": { enabled: false } }
    };

    await user.click(screen.getByRole("button", { name: "Salvar amostra" }));
    expect(await screen.findByText("Informe um nome para a amostra.")).toBeVisible();
    expect((await axe.run(container, options)).violations.map(({ id }) => id)).toEqual([]);

    await user.click(screen.getByRole("button", { name: "Abrir laboratório de overlays" }));
    expect(await screen.findByRole("dialog", { name: "Laboratório de overlays" })).toBeVisible();
    expect((await axe.run(container, options)).violations.map(({ id }) => id)).toEqual([]);
  });
});

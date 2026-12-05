import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { FormEvent } from "react";
import { describe, expect, it, vi } from "vitest";
import { SubmitBar } from "./SubmitBar";

describe("SubmitBar", () => {
  it("dispara cancelamento pelo teclado sem submeter nem redefinir o formulário", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());

    render(
      <form onSubmit={onSubmit}>
        <input aria-label="Rascunho" defaultValue="Original" />
        <SubmitBar onCancel={onCancel} />
      </form>
    );

    const draft = screen.getByRole("textbox", { name: "Rascunho" });
    await user.type(draft, " revisado");
    await user.tab();
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus();
    await user.keyboard("{Enter}");

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(draft).toHaveValue("Original revisado");
  });

  it("preserva o botão legado e respeita um rótulo de cancelamento personalizado", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(
      <>
        <SubmitBar cancelLabel="Descartar legado" />
        <SubmitBar cancelLabel="Voltar" onCancel={onCancel} />
      </>
    );

    expect(screen.getByRole("button", { name: "Descartar legado" })).toHaveAttribute("type", "button");
    await user.click(screen.getByRole("button", { name: "Voltar" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

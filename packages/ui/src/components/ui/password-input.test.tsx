import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef, type FormEvent } from "react";
import { describe, expect, it, vi } from "vitest";
import { PasswordInput } from "./password-input";

describe("PasswordInput", () => {
  it("troca a visibilidade pelo teclado sem perder ref, valor, autocomplete ou enviar o form", async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLInputElement>();
    const submit = vi.fn((event: FormEvent) => event.preventDefault());
    render(
      <form onSubmit={submit}>
        <label htmlFor="example-password">Senha de exemplo</label>
        <PasswordInput
          ref={ref}
          id="example-password"
          name="example"
          autoComplete="new-password"
          defaultValue="Dado sintético"
          aria-describedby="password-help"
          showLabel="Exibir exemplo"
          hideLabel="Mascarar exemplo"
        />
        <p id="password-help">Somente para demonstração.</p>
        <button type="submit">Aplicar</button>
      </form>
    );

    const field = screen.getByLabelText("Senha de exemplo");
    expect(ref.current).toBe(field);
    expect(field).toHaveAttribute("type", "password");
    expect(field).toHaveAttribute("autocomplete", "new-password");
    expect(field).toHaveAttribute("name", "example");
    expect(field).toHaveAccessibleDescription("Somente para demonstração.");
    await user.tab();
    await user.tab();
    const reveal = screen.getByRole("button", { name: "Exibir exemplo" });
    expect(reveal).toHaveFocus();
    expect(reveal).toHaveAttribute("aria-controls", "example-password");

    await user.keyboard("{Enter}");

    expect(field).toHaveAttribute("type", "text");
    expect(field).toHaveValue("Dado sintético");
    expect(screen.getByRole("button", { name: "Mascarar exemplo" })).toHaveFocus();
    await user.keyboard(" ");
    expect(field).toHaveAttribute("type", "password");
    expect(ref.current).toBe(field);
    expect(submit).not.toHaveBeenCalled();
  });

  it("mantém a revelação e o input desativados, e associa id gerado sem expor valor", () => {
    render(<PasswordInput aria-label="Senha desativada" disabled />);
    const field = screen.getByLabelText("Senha desativada");
    const toggle = screen.getByRole("button", { name: "Mostrar senha" });

    expect(field).toBeDisabled();
    expect(field).toHaveAttribute("type", "password");
    expect(toggle).toBeDisabled();
    expect(toggle).toHaveAttribute("aria-controls", field.id);
    expect(field.id).not.toBe("");
  });
});

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { TechnologyRecipe } from "./TechnologyRecipe";

function openRecipe() {
  const user = userEvent.setup();
  render(<MemoryRouter><TechnologyRecipe /></MemoryRouter>);
  return user;
}

describe("receita tecnológica", () => {
  it("associa o erro ao campo e gera JSON com o nome informado ao enviar pelo teclado", async () => {
    const user = openRecipe();
    const name = screen.getByRole("textbox", { name: "Nome do recurso" });
    const steps = screen.getByRole("list", { name: "Etapas da integração" });
    const [first, second] = within(steps).getAllByRole("listitem");
    expect(first).toHaveAttribute("aria-current", "step");

    await user.click(screen.getByRole("button", { name: "Gerar JSON de amostra" }));
    expect(name).toHaveAccessibleDescription("Informe o nome do recurso.");
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(screen.queryByLabelText("JSON da configuração")).toBeNull();
    expect(first).toHaveAttribute("aria-current", "step");

    await user.type(name, "  relatorio-local  {Enter}");
    const json = screen.getByLabelText("JSON da configuração");
    expect(JSON.parse(json.textContent ?? "")).toEqual({ recurso: "relatorio-local" });
    expect(name).not.toHaveAttribute("aria-invalid");
    expect(first).not.toHaveAttribute("aria-current");
    expect(second).toHaveAttribute("aria-current", "step");
    expect(screen.getByRole("link", { name: "Abrir laboratório de estado" }))
      .toHaveAttribute("href", "/patterns/state");
  });

  it("mantém dados e progresso ao trocar o preset e a identidade de amostra", async () => {
    const user = openRecipe();
    const name = screen.getByRole("textbox", { name: "Nome do recurso" });
    await user.type(name, "lista-local");
    await user.click(screen.getByRole("button", { name: "Gerar JSON de amostra" }));
    await user.selectOptions(screen.getByRole("combobox", { name: "Preset visual" }), "legacy");
    await user.selectOptions(screen.getByRole("combobox", { name: "Identidade de amostra" }), "b");

    expect(name).toHaveValue("lista-local");
    expect(screen.getByLabelText("JSON da configuração")).toHaveTextContent(/"recurso": "lista-local"/);
    const steps = screen.getByRole("list", { name: "Etapas da integração" });
    expect(within(steps).getAllByRole("listitem")[1]).toHaveAttribute("aria-current", "step");
  });
});

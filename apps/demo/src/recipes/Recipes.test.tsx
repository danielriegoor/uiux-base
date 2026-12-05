import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { CommercialRecipe } from "./CommercialRecipe";
import { EditorialRecipe } from "./EditorialRecipe";
import { OperationalRecipe } from "./OperationalRecipe";

function openRecipe(recipe: ReactElement) {
  const user = userEvent.setup();
  render(<MemoryRouter>{recipe}</MemoryRouter>);
  return user;
}

describe("receitas por tarefa", () => {
  it("mantém os fragmentos públicos do índice editorial após remontar", () => {
    const first = render(<MemoryRouter><EditorialRecipe /></MemoryRouter>);
    const fragments = ["Critérios de leitura", "Galeria de referências"].map((name) =>
      screen.getByRole("link", { name }).getAttribute("href")!
    );
    first.unmount();
    render(<MemoryRouter><EditorialRecipe /></MemoryRouter>);
    for (const fragment of fragments) {
      expect(document.getElementById(fragment.slice(1))).toBeInTheDocument();
      expect(screen.getAllByRole("link").some((link) => link.getAttribute("href") === fragment)).toBe(true);
    }
  });

  it("move um cartão para a revisão e mantém o filtro local separado da fila", async () => {
    const user = openRecipe(<OperationalRecipe />);
    const board = within(screen.getByRole("region", { name: "Quadro da fila de revisão" }));
    const source = within(board.getByRole("region", { name: "A preparar" }));
    const move = source.getByRole("combobox", { name: "Mover Resumo inicial" });
    await user.selectOptions(move, within(move).getByRole("option", { name: "Em revisão" }));

    const target = within(board.getByRole("region", { name: "Em revisão" }));
    expect(target.getByText("Resumo inicial")).toBeVisible();
    expect(screen.getByText("Resumo inicial movido para Em revisão.")).toBeVisible();

    const search = screen.getByRole("searchbox", { name: "Buscar na fila" });
    await user.type(search, "agenda");
    expect(board.queryByText("Resumo inicial")).not.toBeInTheDocument();
    expect(board.getByText("Agenda de leitura")).toBeVisible();
    await user.clear(search);
    expect(target.getByText("Resumo inicial")).toBeVisible();
  });

  it("confirma uma escolha e preserva o resultado ao trocar aparência", async () => {
    const user = openRecipe(<CommercialRecipe />);
    await user.click(screen.getByRole("button", { name: "Selecionar Revisão pontual" }));
    await user.click(screen.getByRole("button", { name: "Confirmar escolha" }));
    expect(screen.getByText("Você confirmou Revisão pontual na simulação.")).toBeVisible();

    const preset = screen.getByRole("combobox", { name: "Preset visual" });
    const brand = screen.getByRole("combobox", { name: "Identidade de amostra" });
    await user.selectOptions(preset, within(preset).getByRole("option", { name: "Legado" }));
    await user.selectOptions(brand, within(brand).getByRole("option", { name: "Marca B" }));
    expect(preset).toHaveValue("legacy");
    expect(brand).toHaveValue("b");
    expect(screen.getByText("Você confirmou Revisão pontual na simulação.")).toBeVisible();
  });

  it("liga o índice editorial a uma seção real e navega entre as imagens", async () => {
    const user = openRecipe(<EditorialRecipe />);
    const anchor = screen.getByRole("link", { name: "Galeria de referências" });
    expect(document.getElementById(anchor.getAttribute("href")?.slice(1) ?? "")).toBeInTheDocument();
    const gallery = within(screen.getByRole("region", { name: "Referências visuais" }));
    await user.click(gallery.getByRole("button", { name: "Próximo" }));
    expect(gallery.getByText("2 de 2")).toBeVisible();
    expect(gallery.getByRole("img", { name: /Composição vertical/ })).toBeVisible();
  });

});

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { CatalogPage } from "./CatalogPage";
import { capabilities } from "./capabilities";

describe("catálogo de capacidades", () => {
  it("filtra por módulo e distingue a ausência de capacidades experimentais", async () => {
    const user = userEvent.setup();
    render(<MemoryRouter><CatalogPage /></MemoryRouter>);
    const search = screen.getByRole("searchbox", { name: "Buscar capacidades" });
    const media = capabilities.find((entry) => entry.module === "uiux-base/media")!;
    await user.type(search, media.module);
    expect(screen.getByRole("heading", { name: media.title })).toBeVisible();
    expect(screen.queryByRole("heading", { name: capabilities[0].title })).not.toBeInTheDocument();
    await user.clear(search);

    const filter = screen.getByRole("combobox", { name: "Disponibilidade" });
    await user.selectOptions(filter, within(filter).getByRole("option", { name: "Experimental" }));
    expect(screen.getByRole("heading", { name: "Nenhuma capacidade experimental nesta versão" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: media.title })).not.toBeInTheDocument();
  });

  it("abre uma rota real a partir do exemplo catalogado", async () => {
    const user = userEvent.setup();
    const entry = capabilities[0];
    render(
      <MemoryRouter initialEntries={["/catalog"]}>
        <Routes>
          <Route element={<CatalogPage />} path="/catalog" />
          <Route element={<h1>Exemplo aberto</h1>} path={entry.exampleHref} />
        </Routes>
      </MemoryRouter>
    );
    const link = screen.getByRole("link", { name: `Abrir exemplo de ${entry.title}` });
    expect(link).toHaveAttribute("href", entry.exampleHref);
    await user.click(link);
    expect(screen.getByRole("heading", { name: "Exemplo aberto" })).toBeVisible();
  });
});

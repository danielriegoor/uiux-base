import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "./App";

describe("demo app", () => {
  it.each([
    { link: "Catálogo", heading: "Catálogo de capacidades", href: "/catalog" },
    { link: "Receita operacional", heading: "Receita operacional", href: "/recipes/operational" },
    { link: "Receita comercial", heading: "Receita comercial", href: "/recipes/commercial" },
    { link: "Receita editorial", heading: "Receita editorial", href: "/recipes/editorial" },
    { link: "Receita tecnológica", heading: "Receita tecnológica", href: "/recipes/technology" }
  ])("abre $href pela navegação sem trocar a primeira tela", async ({ link, heading, href }) => {
    window.history.pushState({}, "", "/components");
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByRole("heading", { name: "Components" })).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: new RegExp(`^${link}$`) }));
    expect(await screen.findByRole("heading", { name: new RegExp(`^${heading}$`) })).toBeInTheDocument();
    expect(window.location.pathname).toBe(href);
  });

  it("oferece o laboratório de mídia como uma rota opcional", async () => {
    window.history.pushState({}, "", "/components");
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("link", { name: "Mídia e gestos" }));
    expect(await screen.findByRole("heading", { name: "Mídia progressiva" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/patterns/media");
  });

  it("oferece a receita de estado em uma rota própria carregada sob demanda", async () => {
    window.history.pushState({}, "", "/components");
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("link", { name: "Estado e contratos" }));
    expect(await screen.findByRole("heading", { name: "Estado e contratos" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/patterns/state");
  });

  it("abre a vitrine em componentes e navega para forms e feedback", async () => {
    window.history.pushState({}, "", "/components");

    render(<App />);

    expect(
      screen.getByRole("heading", { name: "Components" })
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("link", { name: "Forms" }));
    expect(screen.getByRole("heading", { name: "Forms" })).toBeInTheDocument();
    expect(screen.getByLabelText("Titulo do registro")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("link", { name: "Feedback" }));
    expect(screen.getByRole("heading", { name: "Feedback" })).toBeInTheDocument();
    expect(screen.getByText("Nenhum resultado generico")).toBeInTheDocument();
  });

  it("navega para data-table, dashboard-shell e states", async () => {
    window.history.pushState({}, "", "/components");

    render(<App />);

    await userEvent.click(screen.getByRole("link", { name: "Data table" }));
    expect(screen.getByRole("heading", { name: "Data table" })).toBeInTheDocument();
    expect(
      screen.getByRole("table", { name: "Projetos genericos" })
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("link", { name: "Dashboard shell" }));
    expect(
      screen.getByRole("heading", { name: "Dashboard shell" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "uiux-base-app-kit" })
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("link", { name: "States" }));
    expect(screen.getByRole("heading", { name: "States" })).toBeInTheDocument();
    expect(screen.getByText("Acesso visual bloqueado")).toBeInTheDocument();
  });

  it("redireciona a raiz para components sem landing page", () => {
    window.history.pushState({}, "", "/");

    render(<App />);

    expect(screen.getByRole("heading", { name: "Components" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/components");
  });

  it("navega pelo drawer usando o roteador e troca o tema de todo o app", async () => {
    window.history.pushState({}, "", "/components");
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: "Abrir navegacao principal" }));
    const drawer = screen.getByRole("dialog", { name: "Navegacao principal" });
    await user.click(within(drawer).getByRole("button", { name: "Ativar tema escuro" }));
    expect(document.documentElement).toHaveAttribute("data-ui-theme", "dark");

    const patterns = within(drawer).getByRole("region", { name: "Padroes de app" });
    await user.click(within(patterns).getByRole("link", { name: "Dashboard shell" }));

    expect(screen.getByRole("heading", { name: "Dashboard shell" })).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(window.location.pathname).toBe("/patterns/dashboard-shell");
  });
});

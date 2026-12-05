import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { DashboardShell } from "./DashboardShell";
import { Sidebar } from "./Sidebar";
import { createRouteNav } from "../navigation/routeNav";

function Fixture({ navigate }: { navigate: (path: string) => void }) {
  const [expanded, onExpandedChange] = useState(false);

  return (
    <DashboardShell
      sidebar={
        <Sidebar brand="Áreas" groups={[{
          label: "Operação",
          disclosure: { expanded, onExpandedChange },
          items: createRouteNav([{ href: "/pendencias", label: "Pendências" }], "/pendencias")
        }]}
        renderLink={(item, { ariaCurrent, children, className }) => (
          <a href={item.href} aria-current={ariaCurrent} className={className} onClick={(event) => {
            event.preventDefault();
            if (!event.ctrlKey && !event.metaKey) navigate(item.href);
          }}>{children}</a>
        )} />
      }
    >
      <p>Área de trabalho</p>
    </DashboardShell>
  );
}

describe("Sidebar disclosure", () => {
  it("expande por teclado sem fechar o drawer e mantém rota ativa e cliques modificados", async () => {
    const user = userEvent.setup();
    const navigate = vi.fn();
    render(<Fixture navigate={navigate} />);

    await user.click(screen.getByRole("button", { name: "Abrir navegacao principal" }));
    const drawer = screen.getByRole("dialog", { name: "Navegacao principal" });
    const disclosure = within(drawer).getByRole("button", { name: "Operação" });
    expect(disclosure).toHaveAttribute("aria-expanded", "false");
    expect(within(drawer).queryByRole("link", { name: "Pendências" })).not.toBeInTheDocument();
    disclosure.focus();
    await user.keyboard("{Enter}");

    expect(drawer).toBeVisible();
    expect(disclosure).toHaveAttribute("aria-expanded", "true");
    const link = within(drawer).getByRole("link", { name: "Pendências" });
    expect(link).toHaveAttribute("aria-current", "page");
    await user.keyboard("{Control>}");
    await user.click(link);
    await user.keyboard("{/Control}");

    expect(drawer).toBeVisible();
    expect(navigate).not.toHaveBeenCalled();
    await user.click(link);
    expect(navigate).toHaveBeenCalledExactlyOnceWith("/pendencias");
    expect(drawer).not.toBeInTheDocument();
  });

  it("devolve o foco ao gatilho se o consumidor recolhe um grupo com link focado", () => {
    const items = createRouteNav([{ href: "/pendencias", label: "Pendências" }]);
    const group = (expanded: boolean) => (
      <Sidebar brand="Áreas" groups={[{
        label: "Operação",
        items,
        disclosure: { expanded, onExpandedChange: vi.fn() }
      }]} />
    );
    const { rerender } = render(group(true));
    screen.getByRole("link", { name: "Pendências" }).focus();

    rerender(group(false));

    expect(screen.getByRole("button", { name: "Operação" })).toHaveFocus();
    expect(screen.queryByRole("link", { name: "Pendências" })).not.toBeInTheDocument();
  });
});

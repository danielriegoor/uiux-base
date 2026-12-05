import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { PageHeader } from "../layout/PageHeader";
import { ThemeScope } from "../theme/ThemeScope";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../ui/dropdown-menu";
import { CollectionToolbar } from "./CollectionToolbar";

describe("PageHeader e CollectionToolbar", () => {
  it("separa o heading dos controles e emite mudanças de busca e visualização", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onViewChange = vi.fn();
    render(
      <PageHeader title="Histórico" description="Eventos de exemplo." actions={<button>Novo registro</button>}>
        <CollectionToolbar
          search={{ label: "Buscar eventos", value: "", onChange }}
          resultLabel="5 resultados"
          view={{
            label: "Visualização dos eventos",
            value: "list",
            onChange: onViewChange,
            options: [{ id: "list", label: "Lista" }, { id: "board", label: "Quadro" }]
          }}
        />
      </PageHeader>
    );

    expect(screen.getByRole("heading", { name: "Histórico" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Novo registro" })).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("5 resultados");
    await user.type(screen.getByRole("searchbox", { name: "Buscar eventos" }), "P");
    expect(onChange).toHaveBeenCalledExactlyOnceWith("P");
    expect(screen.getByRole("button", { name: "Lista" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Quadro" }));
    expect(onViewChange).toHaveBeenCalledExactlyOnceWith("board");
  });

  it("preserva foco e mantém filtros abertos quando Escape fecha apenas o menu portalado", async () => {
    const user = userEvent.setup();
    function Fixture() {
      const [open, onOpenChange] = useState(false);

      return (
        <ThemeScope>
          <CollectionToolbar filters={{
            open, onOpenChange, count: 1,
            children: (
              <DropdownMenu>
                <DropdownMenuTrigger>Categoria</DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem>Ativos</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )
          }} />
        </ThemeScope>
      );
    }
    render(<Fixture />);

    const trigger = screen.getByRole("button", { name: /Filtros/ });
    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger).toHaveAttribute("aria-controls", screen.getByRole("region", { name: "Filtros" }).id);
    const menuTrigger = screen.getByRole("button", { name: "Categoria" });
    await user.tab();
    expect(menuTrigger).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    expect(await screen.findByRole("menuitem", { name: "Ativos" })).toHaveFocus();

    await user.keyboard("{Escape}");
    await waitFor(() => expect(menuTrigger).toHaveFocus());
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    await user.keyboard("{Escape}");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
    expect(screen.queryByRole("region", { name: "Filtros" })).not.toBeInTheDocument();
  });
});

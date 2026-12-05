import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { DashboardShell, PortalHostProvider } from "uiux-base-app-kit";
import { describe, expect, it } from "vitest";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "../ui/dialog";
import { Input } from "../ui/input";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSub,
  DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger
} from "../ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../ui/tooltip";
import { ThemeScope } from "./ThemeScope";

describe("contratos visuais da fundação", () => {
  it("faz controles consumirem o papel de raio sem perder o override do consumidor", () => {
    render(
      <>
        <Button>Confirmar</Button>
        <Button className="rounded-none">Cancelar</Button>
        <Input aria-label="Título" />
      </>
    );

    expect(screen.getByRole("button", { name: "Confirmar" }).className).toContain("var(--ui-radius-control");
    expect(screen.getByRole("textbox", { name: "Título" }).className).toContain("var(--radius-md");
    const override = screen.getByRole("button", { name: "Cancelar" });
    expect(override).toHaveClass("rounded-none");
    expect(override.className).not.toContain("var(--ui-radius-control");
  });

  it("permite que className sobrescreva a elevação do controle e do diálogo", () => {
    render(
      <>
        <Input aria-label="Pesquisa" className="shadow-2xl" />
        <Dialog defaultOpen modal={false}>
          <DialogContent className="shadow-2xl">
            <DialogTitle>Elevação personalizada</DialogTitle>
            <DialogDescription>A classe do consumidor tem precedência.</DialogDescription>
          </DialogContent>
        </Dialog>
      </>
    );

    const control = screen.getByRole("textbox", { name: "Pesquisa" });
    const dialog = screen.getByRole("dialog", { name: "Elevação personalizada" });
    for (const element of [control, dialog]) {
      expect(element).toHaveClass("shadow-2xl");
      expect(element.className).not.toContain("var(--ui-shadow");
    }
  });

  it("monta um diálogo inicialmente aberto no container explícito", () => {
    const host = document.createElement("div");
    document.body.append(host);

    try {
      render(
        <Dialog defaultOpen>
          <DialogContent portalContainer={host}>
            <DialogTitle>Detalhes no host</DialogTitle>
            <DialogDescription>Este conteúdo tem destino próprio.</DialogDescription>
          </DialogContent>
        </Dialog>
      );

      expect(host).toContainElement(screen.getByRole("dialog", { name: "Detalhes no host" }));
    } finally {
      host.remove();
    }
  });
});

describe("ThemeScope", () => {
  it("preserva a árvore global e mantém hosts distintos nos escopos irmãos e aninhados", () => {
    const previousTheme = document.documentElement.className;
    document.documentElement.classList.add("dark");

    try {
      render(
        <StrictMode>
          <ThemeScope data-testid="single" theme="dark" preset="modern">
            <Dialog open modal={false}>
              <DialogContent onOpenAutoFocus={(event) => event.preventDefault()}>
                <DialogTitle>Escopo irmão</DialogTitle>
                <DialogDescription>Conteúdo isolado.</DialogDescription>
              </DialogContent>
            </Dialog>
          </ThemeScope>
          <ThemeScope data-testid="outer" theme="light" density="comfortable">
            <div className="overflow-hidden" data-testid="clip">
              <Dialog open modal={false}>
                <DialogContent onOpenAutoFocus={(event) => event.preventDefault()}>
                  <DialogTitle>Escopo externo</DialogTitle>
                  <DialogDescription>Conteúdo no host fora do recorte.</DialogDescription>
                </DialogContent>
              </Dialog>
              <ThemeScope data-testid="inner" theme="dark" preset="legacy" density="compact">
                <Dialog open modal={false}>
                  <DialogContent onOpenAutoFocus={(event) => event.preventDefault()}>
                    <DialogTitle>Escopo interno</DialogTitle>
                    <DialogDescription>Conteúdo no próprio host.</DialogDescription>
                  </DialogContent>
                </Dialog>
              </ThemeScope>
            </div>
          </ThemeScope>
        </StrictMode>
      );

      const scope = screen.getByTestId("outer");
      const inner = screen.getByTestId("inner");
      const sibling = screen.getByTestId("single");
      expect(document.documentElement).toHaveClass("dark");
      expect(scope).toHaveAttribute("data-ui-theme", "light");
      expect(inner).toHaveAttribute("data-ui-preset", "legacy");
      expect(sibling).toHaveAttribute("data-ui-preset", "modern");
      for (const [container, name] of [[scope, "Escopo externo"], [inner, "Escopo interno"], [sibling, "Escopo irmão"]] as const) {
        const dialog = screen.getByRole("dialog", { name });
        expect(dialog.parentElement).toHaveAttribute("data-ui-portal-host");
        expect(dialog.parentElement?.parentElement).toBe(container);
      }
      expect(screen.getByTestId("clip")).not.toContainElement(screen.getByRole("dialog", { name: "Escopo externo" }));
    } finally {
      document.documentElement.className = previousTheme;
    }
  });

  it("aguarda um host pendente antes de montar Dialog, Dropdown, Select e Tooltip", () => {
    const children = (
      <>
        <Dialog defaultOpen modal={false}>
          <DialogContent>
            <DialogTitle>Diálogo pendente</DialogTitle>
            <DialogDescription>Este conteúdo deve aguardar.</DialogDescription>
          </DialogContent>
        </Dialog>
        <DropdownMenu defaultOpen modal={false}>
          <DropdownMenuTrigger>Menu</DropdownMenuTrigger>
          <DropdownMenuContent><DropdownMenuItem>Editar</DropdownMenuItem></DropdownMenuContent>
        </DropdownMenu>
        <Select defaultOpen>
          <SelectTrigger aria-label="Categoria"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="categoria">Categoria A</SelectItem></SelectContent>
        </Select>
        <TooltipProvider>
          <Tooltip defaultOpen>
            <TooltipTrigger>Ajuda</TooltipTrigger>
            <TooltipContent>Ajuda pendente</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </>
    );
    render(<PortalHostProvider container={null}>{children}</PortalHostProvider>);

    expect(document.body.querySelector('[role="dialog"], [role="menu"], [role="listbox"], [role="tooltip"]')).toBeNull();
  });

  it("monta um diálogo defaultOpen no host mesmo no primeiro commit do StrictMode", () => {
    render(
      <StrictMode>
        <ThemeScope data-testid="strict-scope" theme="light">
          <Dialog defaultOpen>
            <DialogContent>
              <DialogTitle>Abertura inicial</DialogTitle>
              <DialogDescription>Portado ao escopo durante a montagem.</DialogDescription>
            </DialogContent>
          </Dialog>
        </ThemeScope>
      </StrictMode>
    );

    const dialog = screen.getByRole("dialog", { name: "Abertura inicial" });
    expect(dialog.parentElement?.parentElement).toBe(screen.getByTestId("strict-scope"));
  });

  it("abre o submenu por teclado no mesmo tema e fora do recorte do menu pai", async () => {
    const user = userEvent.setup();
    render(
      <ThemeScope data-testid="menu-scope" theme="dark">
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger>Operações</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>Mais opções</DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuItem>Exportar</DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          </DropdownMenuContent>
        </DropdownMenu>
      </ThemeScope>
    );

    screen.getByRole("button", { name: "Operações" }).focus();
    await user.keyboard("{ArrowDown}");
    const subTrigger = await screen.findByRole("menuitem", { name: "Mais opções" });
    expect(subTrigger).toHaveFocus();
    await user.keyboard("{ArrowRight}");

    const child = await screen.findByRole("menuitem", { name: "Exportar" });
    const rootMenu = subTrigger.closest('[role="menu"]');
    expect(child).toHaveFocus();
    expect(rootMenu).not.toContainElement(child);
    expect(child.closest("[data-ui-portal-host]")?.parentElement).toBe(screen.getByTestId("menu-scope"));
  });

  it("monta o drawer do DashboardShell no host do tema", async () => {
    const user = userEvent.setup();
    render(
      <ThemeScope data-testid="shell-scope" preset="modern">
        <DashboardShell sidebar={<a href="/itens">Itens</a>}>
          <p>Área de trabalho</p>
        </DashboardShell>
      </ThemeScope>
    );

    await user.click(screen.getByRole("button", { name: "Abrir navegacao principal" }));

    const drawer = screen.getByRole("dialog", { name: "Navegacao principal" });
    expect(drawer.parentElement).toHaveAttribute("data-ui-portal-host");
    expect(drawer.parentElement?.parentElement).toBe(screen.getByTestId("shell-scope"));
  });
});

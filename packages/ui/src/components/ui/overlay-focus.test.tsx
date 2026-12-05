import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ThemeScope } from "../theme/ThemeScope";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "./dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";

function DialogFixture({
  onCloseAutoFocus
}: { onCloseAutoFocus?: (event: Event) => void }) {
  const [showTrigger, setShowTrigger] = useState(true);
  const fallback = useRef<HTMLButtonElement>(null);

  return (
    <ThemeScope theme="dark">
      <button ref={fallback}>Voltar à lista</button>
      <Dialog>
        {showTrigger ? <DialogTrigger>Abrir detalhes</DialogTrigger> : null}
        <DialogContent getFallbackFocus={() => fallback.current} onCloseAutoFocus={onCloseAutoFocus}>
          <DialogTitle>Detalhes</DialogTitle>
          <DialogDescription>Detalhes do registro.</DialogDescription>
          <button onClick={() => setShowTrigger(false)}>Remover gatilho</button>
          <DropdownMenu>
            <DropdownMenuTrigger>Ações</DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem>Revisar</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </DialogContent>
      </Dialog>
    </ThemeScope>
  );
}

function SelectFixture() {
  const [showTrigger, setShowTrigger] = useState(true);
  const fallback = useRef<HTMLButtonElement>(null);

  return (
    <ThemeScope theme="dark">
      <button ref={fallback}>Categorias</button>
      <Select onValueChange={() => setShowTrigger(false)}>
        {showTrigger ? <SelectTrigger aria-label="Escolher categoria"><SelectValue /></SelectTrigger> : null}
        <SelectContent getFallbackFocus={() => fallback.current}>
          <SelectItem value="original">Categoria A</SelectItem>
        </SelectContent>
      </Select>
    </ThemeScope>
  );
}

function DropdownFixture() {
  const [showTrigger, setShowTrigger] = useState(true);
  const fallback = useRef<HTMLButtonElement>(null);

  return (
    <ThemeScope theme="light">
      <button ref={fallback}>Operações disponíveis</button>
      <DropdownMenu modal={false}>
        {showTrigger ? <DropdownMenuTrigger>Opções</DropdownMenuTrigger> : null}
        <DropdownMenuContent getFallbackFocus={() => fallback.current}>
          <DropdownMenuItem onSelect={() => setShowTrigger(false)}>Remover opções</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </ThemeScope>
  );
}

describe("retorno de foco dos overlays", () => {
  it("fecha o menu aninhado antes do diálogo e usa o fallback se o gatilho do diálogo sumiu", async () => {
    const user = userEvent.setup();
    render(<DialogFixture />);

    await user.click(screen.getByRole("button", { name: "Abrir detalhes" }));
    await user.click(screen.getByRole("button", { name: "Remover gatilho" }));
    await user.click(screen.getByRole("button", { name: "Ações" }));
    expect(screen.getByRole("menuitem", { name: "Revisar" })).toBeInTheDocument();

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
    expect(screen.getByRole("dialog", { name: "Detalhes" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: "Ações" })).toHaveFocus());

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.getByRole("button", { name: "Voltar à lista" })).toHaveFocus());
  });

  it("mantém o gatilho conectado como destino padrão e respeita preventDefault explícito", async () => {
    const user = userEvent.setup();
    const custom = vi.fn((event: Event) => {
      if (document.getElementById("destino-especifico")) {
        event.preventDefault();
        document.getElementById("destino-especifico")?.focus();
      }
    });
    const { rerender } = render(<DialogFixture onCloseAutoFocus={custom} />);
    const trigger = screen.getByRole("button", { name: "Abrir detalhes" });
    await user.click(trigger);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(trigger).toHaveFocus());

    rerender(<><button id="destino-especifico">Ação seguinte</button><DialogFixture onCloseAutoFocus={custom} /></>);
    await user.click(screen.getByRole("button", { name: "Abrir detalhes" }));
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.getByRole("button", { name: "Ação seguinte" })).toHaveFocus());
  });

  it("restaura o foco do dropdown se uma ação remove seu gatilho", async () => {
    const user = userEvent.setup();
    render(<DropdownFixture />);

    await user.click(screen.getByRole("button", { name: "Opções" }));
    await user.click(screen.getByRole("menuitem", { name: "Remover opções" }));

    await waitFor(() => expect(screen.getByRole("button", { name: "Operações disponíveis" })).toHaveFocus());
  });

  it("restaura o foco do select se a escolha remove seu gatilho", async () => {
    const user = userEvent.setup();
    const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollIntoView");
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: vi.fn() });

    try {
      render(<SelectFixture />);
      screen.getByRole("combobox", { name: "Escolher categoria" }).focus();
      await user.keyboard("{ArrowDown}");
      const option = await screen.findByRole("option", { name: "Categoria A" });
      await waitFor(() => expect(option).toHaveFocus());
      await user.keyboard("{Enter}");

      await waitFor(() => expect(screen.getByRole("button", { name: "Categorias" })).toHaveFocus());
    } finally {
      if (original) Object.defineProperty(HTMLElement.prototype, "scrollIntoView", original);
      else Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
    }
  });
});

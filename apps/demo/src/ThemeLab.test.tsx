import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { ThemeLab } from "./ThemeLab";

afterEach(() => { delete document.documentElement.dataset.uiTheme; });

describe("laboratório de temas", () => {
  it("altera apenas o tema escolhido, sem assumir o tema do documento", async () => {
    const user = userEvent.setup();
    document.documentElement.dataset.uiTheme = "dark";
    render(<ThemeLab />);
    const light = screen.getByRole("region", { name: "Marca A" });
    const dark = screen.getByRole("region", { name: "Marca B" });
    expect(light.closest("[data-ui-theme]")).toHaveAttribute("data-ui-theme", "light");
    await user.click(screen.getByRole("button", { name: "Alternar tema da marca A" }));
    expect(light.closest("[data-ui-theme]")).toHaveAttribute("data-ui-theme", "dark");
    expect(dark.closest("[data-ui-theme]")).toHaveAttribute("data-ui-theme", "dark");
    expect(document.documentElement).toHaveAttribute("data-ui-theme", "dark");
    await user.click(screen.getByRole("button", { name: "Alternar tema da marca A" }));
    expect(light.closest("[data-ui-theme]")).toHaveAttribute("data-ui-theme", "light");
    expect(dark.closest("[data-ui-theme]")).toHaveAttribute("data-ui-theme", "dark");
    expect(document.documentElement).toHaveAttribute("data-ui-theme", "dark");
  });

  it("preserva o diálogo, o rascunho e o foco quando a marca muda", async () => {
    const user = userEvent.setup();
    render(<ThemeLab />);
    const trigger = screen.getByRole("button", { name: "Abrir diálogo da marca A" });
    await user.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Diálogo da marca A" });
    const input = screen.getByRole("textbox", { name: "Campo no diálogo A" });
    await user.type(input, "Rascunho preservado");
    const toggle = screen.getByRole("button", { name: "Alternar tema no diálogo A" });
    await user.click(toggle);
    expect(screen.getByRole("dialog", { name: "Diálogo da marca A" })).toBe(dialog);
    expect(input).toHaveValue("Rascunho preservado");
    expect(toggle).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(trigger).toHaveFocus();
  });
});

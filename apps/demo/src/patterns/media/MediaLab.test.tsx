import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { MediaLab } from "./MediaLab";

describe("laboratório de mídia", () => {
  it("mantém um único visualizador, conserva a seleção e restaura o foco do diálogo", async () => {
    const user = userEvent.setup();
    render(<MediaLab />);

    const inline = within(screen.getByRole("region", { name: "Galeria de imagens" }));
    await user.click(inline.getByRole("button", { name: "Próximo" }));
    expect(inline.getByText("2 de 3")).toBeVisible();

    const open = screen.getByRole("button", { name: "Visualizar em diálogo" });
    await user.click(open);
    const dialog = within(screen.getByRole("dialog", { name: "Galeria ampliada" }));
    expect(dialog.getByText("2 de 3")).toBeVisible();
    expect(document.querySelectorAll('[aria-label="Galeria de imagens"]')).toHaveLength(1);
    await user.click(dialog.getByRole("button", { name: "Próximo" }));
    expect(dialog.getByText("3 de 3")).toBeVisible();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(open).toHaveFocus();
    expect(within(screen.getByRole("region", { name: "Galeria de imagens" })).getByText("3 de 3")).toBeVisible();
  });

  it("encaminha dimensões e enquadramento ao renderer e mantém a ação da imagem acessível", async () => {
    const user = userEvent.setup();
    render(<MediaLab />);
    const viewer = within(screen.getByRole("region", { name: "Galeria de imagens" }));
    await user.click(viewer.getByRole("button", { name: "Próximo" }));
    const picture = viewer.getByRole("img", { name: "Composição vertical com blocos em tons quentes e frios" });
    expect(picture).toHaveAttribute("width", "300");
    expect(picture).toHaveAttribute("height", "420");
    expect(picture).toHaveStyle({ objectFit: "contain" });

    const fit = screen.getByRole("combobox", { name: "Enquadramento da imagem" });
    await user.selectOptions(fit, within(fit).getByRole("option", { name: "Preencher o quadro" }));
    expect(picture).toHaveStyle({ objectFit: "cover" });
    await user.click(viewer.getByRole("button", { name: "Ver dimensões de Formas em retrato" }));
    expect(screen.getByText("Formas em retrato · 300 × 420 px")).toBeVisible();
  });
});

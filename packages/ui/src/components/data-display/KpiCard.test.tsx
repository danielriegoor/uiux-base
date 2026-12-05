import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { KpiCard } from "./KpiCard";

describe("KpiCard", () => {
  it("apresenta em texto a tendência explícita sem deduzir seu sentido pelo valor", () => {
    render(
      <>
        <KpiCard label="Custo" value="R$ 300" trend="+5%" trendTone="danger" />
        <KpiCard label="Economia" value="R$ 120" trend="+5%" trendTone="success" />
      </>
    );

    const [cost, savings] = screen.getAllByRole("article");
    expect(cost).toHaveTextContent("Desfavorável");
    expect(savings).toHaveTextContent("Favorável");
    expect(within(cost).getByText("+5%")).toBeVisible();
    expect(within(savings).getByText("+5%")).toBeVisible();
  });

  it("mantém o conteúdo e o tom de sucesso legado quando não há tone explícito", () => {
    render(<KpiCard label="Economia" value="R$ 120" trend="Alta de 8%" />);
    const trend = screen.getByText("Alta de 8%");

    expect(trend).toHaveTextContent(/^Alta de 8%$/);
    expect(trend).toHaveClass("text-[var(--ui-success-text)]");
  });
});

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  Card,
  CardBody,
  CardButton,
  CardDescription,
  CardFooter,
  CardHeader,
  CardLink,
  CardMedia,
  CardTitle
} from "./Card";

describe("Card", () => {
  it("compõe conteúdo sem tornar a superfície inteira interativa", () => {
    const cardRef = createRef<HTMLElement>();
    const mediaRef = createRef<HTMLDivElement>();
    const title = "Uma descrição de catálogo longa que continua legível quando a largura disponível diminui";

    render(
      <Card aria-labelledby="card-title" className="catalog-card" ref={cardRef}>
        <CardMedia ref={mediaRef} aria-label="Ilustração">
          <svg aria-hidden="true" viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" /></svg>
        </CardMedia>
        <CardHeader>
          <CardTitle as="h3" id="card-title">{title}</CardTitle>
          <CardDescription>Descrição do item</CardDescription>
        </CardHeader>
        <CardBody>Detalhes da ficha</CardBody>
        <CardFooter>
          <a href="/detalhes">Abrir detalhes</a>
        </CardFooter>
      </Card>
    );

    const card = screen.getByRole("article", { name: title });
    expect(cardRef.current).toBe(card);
    expect(card).toHaveClass("catalog-card");
    expect(within(card).getByRole("heading", { level: 3, name: title })).toBeVisible();
    expect(within(card).getByText("Descrição do item")).toBeVisible();
    expect(within(card).getByText("Detalhes da ficha")).toBeVisible();
    expect(within(card).getByRole("link", { name: "Abrir detalhes" })).toHaveAttribute("href", "/detalhes");
    expect(mediaRef.current).toBe(screen.getByLabelText("Ilustração"));
  });

  it("preserva a sombra passada pelo consumidor como classe", () => {
    render(
      <>
        <Card aria-label="Sombra padrão" />
        <Card aria-label="Sombra customizada" className="shadow-2xl" />
      </>
    );

    const defaultCard = screen.getByRole("article", { name: "Sombra padrão" });
    const customCard = screen.getByRole("article", { name: "Sombra customizada" });

    expect(defaultCard.className).toContain("--ui-shadow-surface");
    expect(customCard).toHaveClass("shadow-2xl");
    expect(customCard.className).not.toContain("--ui-shadow-surface");
  });

  it("deixa a escolha de landmark e nível do título com o consumidor", () => {
    render(
      <Card as="section" aria-labelledby="section-title">
        <CardTitle id="section-title">Resumo</CardTitle>
        <Card as="div" data-testid="plain-card">
          <CardTitle as="h4">Subseção</CardTitle>
        </Card>
      </Card>
    );

    expect(screen.getByRole("region", { name: "Resumo" })).toBeVisible();
    expect(screen.getByRole("heading", { level: 2, name: "Resumo" })).toBeVisible();
    expect(screen.getByRole("heading", { level: 4, name: "Subseção" })).toBeVisible();
    expect(screen.getByTestId("plain-card").tagName).toBe("DIV");
  });

  it("usa link nativo com destino, foco e ref", async () => {
    const user = userEvent.setup();
    const linkRef = createRef<HTMLAnchorElement>();

    render(<CardLink href="/galeria" ref={linkRef}>Ver galeria</CardLink>);

    const link = screen.getByRole("link", { name: "Ver galeria" });
    expect(linkRef.current).toBe(link);
    expect(link).toHaveAttribute("href", "/galeria");
    await user.tab();
    expect(link).toHaveFocus();
  });

  it("ativa o botão pelo teclado sem submeter e respeita disabled", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const onDisabledClick = vi.fn();
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const buttonRef = createRef<HTMLButtonElement>();

    render(
      <form onSubmit={onSubmit}>
        <CardButton onClick={onClick} ref={buttonRef}>Selecionar</CardButton>
        <CardButton disabled onClick={onDisabledClick}>Indisponível</CardButton>
      </form>
    );

    const button = screen.getByRole("button", { name: "Selecionar" });
    const disabledButton = screen.getByRole("button", { name: "Indisponível" });
    expect(buttonRef.current).toBe(button);
    await user.tab();
    expect(button).toHaveFocus();
    await user.keyboard("{Enter}");
    await user.click(disabledButton);
    expect(onClick).toHaveBeenCalledOnce();
    expect(disabledButton).toBeDisabled();
    expect(onDisabledClick).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

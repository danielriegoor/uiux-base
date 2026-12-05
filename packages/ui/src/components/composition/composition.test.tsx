import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CardGrid } from "./CardGrid";
import { Container } from "./Container";
import { FAQ } from "./FAQ";
import { Section } from "./Section";
import { SectionHeading } from "./SectionHeading";
import { Stepper } from "./Stepper";

const questions = [
  { id: "prazo", question: "Qual é o prazo?", answer: <p>Dois dias úteis.</p> },
  { id: "dados", question: "O que preciso informar?", answer: <ul><li>Seu nome.</li></ul> }
];

const steps = [
  { id: "preparar", title: "Preparar" },
  { id: "revisar", title: "Revisar", description: <p>Confira os dados.</p> },
  { id: "enviar", title: "Enviar" }
];

describe("componentes de composição", () => {
  it("compõe uma região rotulada com nível de título explícito e preserva a semântica dos cards", () => {
    render(
      <Container id="painel">
        <Section aria-labelledby="resumo">
          <SectionHeading
            description={<ul><li>Dados atualizados.</li></ul>}
            headingId="resumo"
            headingLevel={3}
            title="Resumo"
          />
          <CardGrid aria-label="Registros" columns={4} role="group">
            <article aria-label="Registro A">Dados de A</article>
            <article aria-label="Registro B">Dados de B</article>
          </CardGrid>
        </Section>
      </Container>
    );

    const region = screen.getByRole("region", { name: "Resumo" });
    expect(region.closest("#painel")).toBeInTheDocument();
    expect(within(region).getByRole("heading", { level: 3, name: "Resumo" })).toBeInTheDocument();
    expect(within(region).getByRole("listitem")).toHaveTextContent("Dados atualizados.");
    const grid = within(region).getByRole("group", { name: "Registros" });
    expect(within(grid).getAllByRole("article").map((card) => card.textContent))
      .toEqual(["Dados de A", "Dados de B"]);
    expect(grid).not.toHaveAttribute("columns");
  });

  it("mantém perguntas focáveis e permite abrir e fechar cada resposta de modo independente", async () => {
    const user = userEvent.setup();
    render(<FAQ items={questions} />);

    const first = screen.getByText("Qual é o prazo?").closest("summary");
    const second = screen.getByText("O que preciso informar?").closest("summary");
    const firstDetails = first?.closest("details");
    const secondDetails = second?.closest("details");
    expect(first).not.toBeNull();
    expect(second).not.toBeNull();
    expect(firstDetails).not.toHaveAttribute("open");
    expect(secondDetails).not.toHaveAttribute("open");

    await user.tab();
    expect(first).toHaveFocus();
    await user.click(screen.getByText("Qual é o prazo?"));
    expect(firstDetails).toHaveAttribute("open");
    await user.click(screen.getByText("O que preciso informar?"));
    expect(firstDetails).toHaveAttribute("open");
    expect(secondDetails).toHaveAttribute("open");
    await user.click(screen.getByText("Qual é o prazo?"));
    expect(firstDetails).not.toHaveAttribute("open");
    expect(secondDetails).toHaveAttribute("open");
  });

  it("reflete a etapa atual fornecida pelo consumidor em uma lista ordenada", () => {
    const { rerender } = render(
      <Stepper aria-label="Etapas do envio" currentStepId="preparar" steps={steps} />
    );
    const list = screen.getByRole("list", { name: "Etapas do envio" });
    const [first, second, third] = within(list).getAllByRole("listitem");
    expect(list.tagName).toBe("OL");
    expect(first).toHaveTextContent("Preparar");
    expect(first).toHaveAttribute("aria-current", "step");
    expect(second).not.toHaveAttribute("aria-current");
    expect(third).not.toHaveAttribute("aria-current");
    expect(within(list).queryByRole("button")).toBeNull();

    rerender(<Stepper aria-label="Etapas do envio" currentStepId="revisar" steps={steps} />);
    expect(first).not.toHaveAttribute("aria-current");
    expect(second).toHaveAttribute("aria-current", "step");
    expect(second).toHaveTextContent("Confira os dados.");
  });

  it("inclui títulos, respostas completas e progresso no HTML inicial", () => {
    const markup = renderToStaticMarkup(
      <Container>
        <Section>
          <SectionHeading
            description={<ul><li>Etapas e perguntas.</li></ul>}
            headingId="ajuda"
            title="Ajuda"
          />
          <FAQ items={questions} />
          <Stepper aria-label="Etapas do envio" currentStepId="revisar" steps={steps} />
        </Section>
      </Container>
    );
    const document = new DOMParser().parseFromString(markup, "text/html");
    expect(document.querySelector("section > header > h2#ajuda")?.textContent).toBe("Ajuda");
    expect(document.querySelector("header ul li")?.textContent).toBe("Etapas e perguntas.");
    expect(document.querySelector("details > summary")?.textContent).toBe("Qual é o prazo?");
    expect(document.querySelector("details p")?.textContent).toBe("Dois dias úteis.");
    expect(document.querySelector("details ul li")?.textContent).toBe("Seu nome.");
    expect(document.querySelector('ol > li[aria-current="step"] p')?.textContent).toBe("Confira os dados.");
    expect(document.getElementById("prazo")).toBeNull();
  });
});

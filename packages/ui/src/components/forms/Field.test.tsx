import { render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Field, FieldDescription, FieldError, FieldLabel } from "./Field";

describe("Field", () => {
  it("associa required, invalid, disabled e status de envio ao controle sem clonar wrappers", () => {
    render(
      <>
        <p id="contexto">Contexto próprio.</p>
        <Field
          label="Identificador"
          description="Use somente dígitos."
          error="Valor incorreto."
          required
          disabled
          pending
          pendingMessage="Verificando identificador."
          renderControl={(getControlProps) => (
            <section>
              <input {...getControlProps({ "aria-describedby": "contexto" })} />
            </section>
          )}
        />
      </>
    );
    const field = screen.getByRole("textbox", { name: "Identificador" });

    expect(field).toBeRequired();
    expect(field).toBeDisabled();
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAttribute("aria-busy", "true");
    expect(field).toHaveAccessibleDescription("Contexto próprio. Use somente dígitos. Valor incorreto. Verificando identificador.");
    expect(screen.getByRole("status")).toHaveTextContent("Verificando identificador.");
    expect(screen.getByRole("alert")).toHaveTextContent("Valor incorreto.");
  });

  it("mantém edição durante pending e respeita atributos explícitos do consumidor", () => {
    render(
      <Field
        label="Rascunho"
        disabled
        invalid
        pending
        renderControl={(getControlProps) => (
          <input {...getControlProps({
            disabled: false,
            "aria-disabled": false,
            "aria-invalid": "spelling",
            "aria-busy": false
          })} />
        )}
      />
    );
    const field = screen.getByRole("textbox", { name: "Rascunho" });
    expect(field).not.toBeDisabled();
    expect(field).toHaveAttribute("aria-disabled", "false");
    expect(field).toHaveAttribute("aria-invalid", "spelling");
    expect(field).toHaveAttribute("aria-busy", "false");
  });

  it("preserva conteúdo rico associado ao campo depois do parse do HTML SSR", () => {
    const markup = renderToStaticMarkup(
      <Field
        label="Campos do registro"
        description={<div>Confira estes dados.</div>}
        error={<ul><li>Informe um nome.</li></ul>}
        pending
        pendingMessage={<div>Salvando campos.</div>}
        renderControl={(getControlProps) => <input {...getControlProps()} />}
      />
    );

    const document = new DOMParser().parseFromString(markup, "text/html");
    const descriptionIds = document.querySelector("input")?.getAttribute("aria-describedby")?.split(" ");
    expect(descriptionIds?.map((id) => document.getElementById(id)?.textContent))
      .toEqual(["Confira estes dados.", "Informe um nome.", "Salvando campos."]);
    expect(document.querySelector('[role="alert"] li')?.textContent).toBe("Informe um nome.");
  });

  it("oferece subcomponentes compatíveis com atributos nativos", () => {
    render(
      <>
        <FieldLabel htmlFor="manual">Campo manual</FieldLabel>
        <input aria-describedby="manual-description manual-error" id="manual" />
        <FieldDescription id="manual-description">Ajuda manual.</FieldDescription>
        <FieldError id="manual-error">Erro manual.</FieldError>
      </>
    );

    expect(screen.getByRole("textbox", { name: "Campo manual" }))
      .toHaveAccessibleDescription("Ajuda manual. Erro manual.");
    expect(screen.getByRole("alert")).toHaveTextContent("Erro manual.");
  });
});

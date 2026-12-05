import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FieldGroup, type FieldGroupProps } from "./FieldGroup";

type RenderControl = NonNullable<FieldGroupProps["renderControl"]>;

describe("FieldGroup", () => {
  it("associa label, hint e erro ao control opt-in, inclusive em wrappers compostos", () => {
    const renderName: RenderControl = (getControlProps) => (
      <section>
        <input {...getControlProps({ "aria-describedby": "contexto contexto" })} />
      </section>
    );
    const renderEmail: RenderControl = (getControlProps) => <input {...getControlProps()} />;

    render(
      <>
        <p id="contexto">Nome público.</p>
        <FieldGroup
          label="Nome"
          hint="Use o nome completo."
          error="Informe o sobrenome."
          required
          renderControl={renderName}
        />
        <FieldGroup
          label="Email"
          htmlFor="email-customizado"
          hint="Use um email de contato."
          error="Informe um email válido."
          renderControl={renderEmail}
        />
      </>
    );

    const name = screen.getByRole("textbox", { name: "Nome" });
    const email = screen.getByRole("textbox", { name: "Email" });
    expect(name).toHaveAccessibleDescription("Nome público. Use o nome completo. Informe o sobrenome.");
    expect(name).toBeRequired();
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(email).toHaveAttribute("id", "email-customizado");
    expect(email).toHaveAccessibleDescription("Use um email de contato. Informe um email válido.");
    expect(name.id).not.toBe(email.id);
  });

  it("preserva ARIA do consumidor e mantém children legados", () => {
    const renderControl: RenderControl = (getControlProps) => (
      <input {...getControlProps({ "aria-invalid": "grammar", "aria-required": true })} />
    );
    render(
      <>
        <FieldGroup label="Revisão" error="Revise o campo." renderControl={renderControl} />
        <FieldGroup label="Legado" htmlFor="legado">
          <div><input id="legado" placeholder="Texto antigo" /></div>
        </FieldGroup>
      </>
    );

    const control = screen.getByRole("textbox", { name: "Revisão" });
    expect(control).toHaveAttribute("aria-invalid", "grammar");
    expect(control).toHaveAttribute("aria-required", "true");
    expect(control).toHaveAccessibleDescription("Revise o campo.");
    expect(screen.getByRole("alert").tagName).toBe("P");
    expect(screen.getByRole("textbox", { name: "Legado" })).toHaveAttribute("placeholder", "Texto antigo");
  });

  it("preserva o nome acessível exato do campo obrigatório legado", () => {
    render(
      <FieldGroup label="Legado" htmlFor="legado-obrigatorio" required>
        <input id="legado-obrigatorio" required />
      </FieldGroup>
    );

    const control = screen.getByRole<HTMLInputElement>("textbox", { name: "Legado*" });
    expect(control).toBeRequired();
    expect(control.labels?.item(0)?.textContent).toBe("Legado*");
  });

  it("deriva aria-required para controle customizado e respeita override explícito", () => {
    const renderEditable: RenderControl = (getControlProps) => {
      const props = getControlProps();
      return (
        <div
          aria-label="Entrada composta"
          aria-required={props["aria-required"]}
          contentEditable
          id={props.id}
          role="textbox"
        />
      );
    };
    const renderOverride: RenderControl = (getControlProps) => (
      <input {...getControlProps({ "aria-required": false, required: false })} />
    );

    render(
      <>
        <FieldGroup label="Entrada composta" required renderControl={renderEditable} />
        <FieldGroup label="Entrada condicional" required renderControl={renderOverride} />
      </>
    );

    expect(screen.getByRole("textbox", { name: "Entrada composta" })).toBeRequired();
    expect(screen.getByRole("textbox", { name: "Entrada condicional" })).not.toBeRequired();
  });
});

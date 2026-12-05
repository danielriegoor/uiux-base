import { useId, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Button, Field, Input, Section, SectionHeading, Stepper, type StepperStep } from "uiux-base";
import { RecipeAppearance, recipeLinkClass } from "./RecipeAppearance";

const steps: readonly StepperStep[] = [
  { id: "nomear", title: "Nomear o recurso", description: "Defina a chave do recurso usado na amostra." },
  { id: "conferir", title: "Conferir o JSON", description: "Veja como o valor aparece na configuração." },
  { id: "experimentar", title: "Experimentar cenários de estado", description: "Use o laboratório para explorar respostas e conflitos de gravação." }
];

export function TechnologyRecipe() {
  const headingId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [resourceName, setResourceName] = useState("");
  const [submittedName, setSubmittedName] = useState<string | null>(null);
  const error = submittedName === "" && !resourceName.trim()
    ? "Informe o nome do recurso."
    : undefined;

  function generateSample(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = resourceName.trim();
    setSubmittedName(name);
    if (!name) {
      input.current?.focus();
    }
  }

  return (
    <RecipeAppearance>
      <Section aria-labelledby={headingId} className="py-2">
        <SectionHeading
          description="Dê um nome ao recurso e confira a configuração gerada no navegador."
          headingId={headingId}
          title="Integração por etapas"
        />
        <div className="grid min-w-0 items-start gap-4 lg:grid-cols-2">
          <Stepper aria-label="Etapas da integração" currentStepId={submittedName ? "conferir" : "nomear"} steps={steps} />
          <form className="grid min-w-0 gap-3" noValidate onSubmit={generateSample}>
            <Field
              error={error}
              label="Nome do recurso"
              renderControl={(getControlProps) => (
                <Input
                  {...getControlProps()}
                  autoComplete="off"
                  name="recurso"
                  onChange={(event) => setResourceName(event.currentTarget.value)}
                  ref={input}
                  value={resourceName}
                />
              )}
              required
            />
            <Button className="h-auto min-h-11 max-w-full justify-self-start whitespace-normal" type="submit">
              Gerar JSON de amostra
            </Button>
            <div aria-live="polite">
              {submittedName && (
                <pre
                  aria-label="JSON da configuração"
                  className="rounded-[var(--ui-radius-surface,0.5rem)] border border-[var(--ui-border-default)] bg-[var(--ui-surface-panel)] p-3 wrap-anywhere whitespace-pre-wrap text-sm text-[var(--ui-text-strong)]"
                  role="region"
                >
                  <code>{JSON.stringify({ recurso: submittedName }, null, 2)}</code>
                </pre>
              )}
            </div>
          </form>
        </div>
        <Link className={recipeLinkClass} to="/patterns/state">Abrir laboratório de estado</Link>
      </Section>
    </RecipeAppearance>
  );
}

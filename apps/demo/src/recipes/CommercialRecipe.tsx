import { useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Button, Card, CardBody, CardDescription, CardGrid, CardHeader, CardTitle, FAQ, Section, SectionHeading, Stepper } from "uiux-base";
import { RecipeAppearance, recipeLinkClass } from "./RecipeAppearance";

const services = [
  { id: "one", title: "Revisão pontual", description: "Uma rodada para avaliar um material e indicar o próximo ajuste." },
  { id: "series", title: "Acompanhamento", description: "Rodadas sucessivas para revisar novas versões e comparar decisões." }
] as const;
type Service = typeof services[number];

const steps = [
  { id: "choice", title: "Escolher serviço" },
  { id: "review", title: "Revisar escolha" },
  { id: "confirmed", title: "Confirmar simulação" }
];

const questions = [
  { id: "difference", question: "Qual é a diferença entre as opções?", answer: "A revisão pontual cobre uma rodada. O acompanhamento divide o trabalho em rodadas para comparar novas versões." },
  { id: "receipt", question: "Onde encontro a confirmação?", answer: "A etapa final mostra o serviço escolhido nesta página." }
];

const wrapButton = "h-auto min-h-11 max-w-full whitespace-normal py-2";

export function CommercialRecipe() {
  const heading = useId();
  const faqHeading = useId();
  const [selected, setSelected] = useState<Service>();
  const [confirmed, setConfirmed] = useState(false);
  const choiceTrigger = useRef<HTMLButtonElement | null>(null);
  const current = confirmed ? "confirmed" : selected ? "review" : "choice";

  function choose(service?: Service, trigger?: HTMLButtonElement) {
    if (trigger) choiceTrigger.current = trigger;
    setSelected(service);
    setConfirmed(false);
    if (!service) choiceTrigger.current?.focus();
  }

  return (
    <RecipeAppearance>
      <Section aria-labelledby={heading} className="grid min-w-0 gap-4">
        <SectionHeading description="Compare os escopos e confirme sua escolha na simulação." headingId={heading} title="Escolha de serviço" />
        <Stepper currentStepId={current} steps={steps} />
        <CardGrid columns={2}>
          {services.map((service) => (
            <Card key={service.id}>
              <CardHeader>
                <CardTitle as="h3">{service.title}</CardTitle>
                <CardDescription>{service.description}</CardDescription>
              </CardHeader>
              <CardBody>
                <Button aria-pressed={selected?.id === service.id} className={wrapButton} onClick={(event) => choose(service, event.currentTarget)} type="button" variant="outline">
                  Selecionar {service.title}
                </Button>
              </CardBody>
            </Card>
          ))}
        </CardGrid>
        {selected ? (
          <Card as="div">
            <CardHeader>
              <CardTitle as="h3">{confirmed ? "Escolha confirmada" : "Resumo da escolha"}</CardTitle>
              <CardDescription role="status">
                {confirmed ? `Você confirmou ${selected.title} na simulação.` : selected.title}
              </CardDescription>
            </CardHeader>
            <CardBody className="flex min-w-0 flex-wrap items-center gap-2">
              <Button className={wrapButton} onClick={() => { if (confirmed) choose(); else setConfirmed(true); }} type="button">
                {confirmed ? "Escolher outro serviço" : "Confirmar escolha"}
              </Button>
              {confirmed ? null : <Button className={wrapButton} onClick={() => choose()} type="button" variant="outline">Alterar escolha</Button>}
            </CardBody>
          </Card>
        ) : null}
      </Section>
      <Section aria-labelledby={faqHeading} className="grid min-w-0 gap-3">
        <SectionHeading headingId={faqHeading} headingLevel={3} title="Perguntas frequentes" />
        <FAQ items={questions} />
        <Link className={`${recipeLinkClass} justify-self-start`} to="/patterns/forms">Abrir laboratório de formulários</Link>
      </Section>
    </RecipeAppearance>
  );
}

import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardBody, CardDescription, CardGrid, CardHeader, CardTitle, Container, EmptyState, Field, Input, Section, SectionHeading } from "uiux-base";
import { capabilities, recipeLinks, type Capability, type CapabilityStatus } from "./capabilities";

const availability: Record<CapabilityStatus, string> = {
  available: "Disponível",
  recipe: "Receita",
  experimental: "Experimental"
};

const linkClasses = "inline-flex min-h-11 max-w-full items-center wrap-anywhere text-sm font-medium text-[var(--ui-text-body)] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-ring)]";

function searchText(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-BR");
}

function CapabilityCard({ capability }: { capability: Capability }) {
  const name = useId();
  const exampleLabel = capability.exampleLabel ?? "Abrir exemplo";
  const facts = [
    { label: "Quando usar", value: capability.when },
    { label: "Quando evitar", value: capability.avoid },
    { label: "Props e eventos", value: capability.contracts },
    { label: "Acessibilidade", value: capability.accessibility },
    { label: "Carregamento", value: capability.loading }
  ];

  return (
    <Card aria-labelledby={name} as="article" className="min-w-0">
      <CardHeader>
        <CardTitle id={name}>{capability.title}</CardTitle>
        <CardDescription>{capability.summary}</CardDescription>
        <p className="m-0 wrap-anywhere text-sm text-[var(--ui-text-body)]"><code>{capability.module}</code> · {availability[capability.status]}</p>
      </CardHeader>
      <CardBody className="grid min-w-0 gap-3">
        <details className="min-w-0">
          <summary className="min-h-11 cursor-pointer content-center rounded-md text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-ring)]">Contratos e dependências</summary>
          <dl className="m-0 grid min-w-0 gap-2 wrap-anywhere text-sm leading-6">
            {facts.map(({ label, value }) => (
              <div key={label}>
                <dt className="font-semibold">{label}</dt>
                <dd className="m-0">{value}</dd>
              </div>
            ))}
            {capability.exports.length ? (
              <div>
                <dt className="font-semibold">Exports</dt>
                <dd className="m-0"><code>{capability.exports.join(", ")}</code></dd>
              </div>
            ) : null}
            {capability.dependencies.length ? (
              <div>
                <dt className="font-semibold">Dependências</dt>
                <dd className="m-0">{capability.dependencies.join(", ")}</dd>
              </div>
            ) : null}
            {capability.css.length ? (
              <div>
                <dt className="font-semibold">Estilos</dt>
                <dd className="m-0"><code>{capability.css.join(", ")}</code></dd>
              </div>
            ) : null}
          </dl>
        </details>
        <div className="flex min-w-0 flex-wrap gap-x-4 gap-y-1">
          <Link aria-label={capability.exampleLabel ?? `${exampleLabel} de ${capability.title}`} className={linkClasses} to={capability.exampleHref}>{exampleLabel}</Link>
          <a aria-label={`Ler documentação de ${capability.title}`} className={linkClasses} href={capability.docsHref}>Ler documentação</a>
        </div>
      </CardBody>
    </Card>
  );
}

export function CatalogPage() {
  const recipeHeading = useId();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<CapabilityStatus | "all">("all");
  const term = searchText(search.trim());
  const visible = capabilities.filter((entry) => (status === "all" || status === entry.status) && (
    !term || searchText([entry.title, entry.module, entry.summary, ...entry.exports].join(" ")).includes(term)
  ));
  const hasExperimental = capabilities.some((entry) => entry.status === "experimental");

  return (
    <Container className="grid min-w-0 gap-5 px-0">
      <div aria-label="Filtros do catálogo" className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end" role="group">
        <Field className="min-w-0 sm:grow sm:basis-60" label="Buscar capacidades" renderControl={(props) => (
          <Input {...props()} onChange={(event) => setSearch(event.currentTarget.value)} placeholder="Nome, módulo ou export" type="search" value={search} />
        )} />
        <Field label="Disponibilidade" renderControl={(props) => (
          <select
            {...props()}
            className="h-11 w-full max-w-full rounded-[var(--ui-radius-control,var(--radius-md,0.375rem))] border border-[color:var(--ui-border-control,var(--ui-border-strong))] bg-[var(--ui-surface-panel)] px-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-ring)]"
            onChange={(event) => setStatus(event.currentTarget.value as CapabilityStatus | "all")}
            value={status}
          >
            <option value="all">Todas</option>
            {Object.entries(availability).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        )} />
      </div>
      <p aria-atomic="true" className="m-0 text-sm text-[var(--ui-text-muted)]" role="status">{visible.length} {visible.length === 1 ? "capacidade" : "capacidades"}</p>
      {visible.length ? (
        <CardGrid columns={2}>{visible.map((capability) => <CapabilityCard capability={capability} key={capability.id} />)}</CardGrid>
      ) : (
        <EmptyState title={status === "experimental" && !hasExperimental ? "Nenhuma capacidade experimental nesta versão" : "Nenhuma capacidade encontrada"} />
      )}
      <Section aria-labelledby={recipeHeading} className="grid min-w-0 gap-3">
        <SectionHeading description="Veja como os componentes se combinam em tarefas diferentes." headingId={recipeHeading} title="Receitas por tarefa" />
        <CardGrid columns={2}>
          {recipeLinks.map(({ href, title, description }) => (
            <Card key={href}>
              <CardHeader>
                <CardTitle as="h3">{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
              <CardBody>
                <Link aria-label={`Abrir receita ${title.toLocaleLowerCase("pt-BR")}`} className={linkClasses} to={href}>Abrir receita</Link>
              </CardBody>
            </Card>
          ))}
        </CardGrid>
      </Section>
    </Container>
  );
}

import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { CollectionToolbar, Section, SectionHeading } from "uiux-base";
import { Kanban, type KanbanMoveIntent } from "uiux-base/kanban";
import "uiux-base/kanban.css";
import { applyLocalMove, type DemoColumn } from "../patterns/kanban/kanban-fixture";
import { RecipeAppearance, recipeLinkClass } from "./RecipeAppearance";

const initialColumns: DemoColumn[] = [
  { id: "prepare", label: "A preparar", cards: [
    { id: "summary", label: "Resumo inicial", note: "Reunir o contexto de leitura." },
    { id: "agenda", label: "Agenda de leitura", note: "Definir a ordem das amostras." },
    { id: "reference", label: "Referências do lote", note: "Separar os materiais que serão comparados." },
    { id: "checklist", label: "Lista de critérios de revisão", note: "Conferir proporções, acessibilidade e retorno de foco." }
  ] },
  { id: "review", label: "Em revisão", cards: [
    { id: "sample", label: "Material de amostra", note: "Conferir o conteúdo antes da entrega." }
  ] },
  { id: "done", label: "Concluído", cards: [
    { id: "archive", label: "Caderno de notas", note: "Registrar os pontos já verificados." }
  ] }
];

export function OperationalRecipe() {
  const heading = useId();
  const [columns, setColumns] = useState(initialColumns);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const term = search.trim().toLocaleLowerCase("pt-BR");
  const visible = term ? columns.map((column) => ({
    ...column,
    cards: column.cards.filter((card) => `${card.label} ${card.note}`.toLocaleLowerCase("pt-BR").includes(term))
      .map((card) => ({ ...card, disabled: true }))
  })) : columns;
  const total = visible.reduce((sum, column) => sum + column.cards.length, 0);

  function move(intent: KanbanMoveIntent) {
    if (term) return;
    const next = applyLocalMove(columns, intent);
    if (next === columns) return;
    const target = next.find((column) => column.id === intent.to.columnId);
    const card = target?.cards.find((item) => item.id === intent.cardId);
    if (!card || !target) return;
    setColumns(next);
    setNotice(`${card.label} movido para ${target.label}.`);
  }

  return (
    <RecipeAppearance>
      <Section aria-labelledby={heading} className="grid min-w-0 gap-3">
        <SectionHeading description="Busque um material e acompanhe sua passagem pelas etapas da equipe." headingId={heading} title="Fila de revisão" />
        <CollectionToolbar
          resultLabel={`${total} ${total === 1 ? "material" : "materiais"}`}
          search={{ label: "Buscar na fila", onChange: setSearch, placeholder: "Nome ou descrição do material", value: search }}
        />
        {term ? <p className="m-0 text-sm text-[var(--ui-text-muted)]">Limpe a busca para reorganizar a fila.</p> : null}
        <div className="h-[clamp(18rem,62dvh,38rem)] min-h-0 min-w-0">
          <Kanban label="Quadro da fila de revisão" columns={visible} onMove={move} renderCard={(card) => (
            <div className="grid min-w-0 gap-1 wrap-anywhere">
              <p className="m-0 text-sm font-semibold">{card.label}</p>
              <p className="m-0 text-xs text-[var(--ui-text-muted)]">{card.note}</p>
            </div>
          )} />
        </div>
        <p aria-atomic="true" className={notice ? "m-0 text-sm text-[var(--ui-text-body)]" : "sr-only"} role="status">{notice}</p>
        <Link className={`${recipeLinkClass} justify-self-start`} to="/patterns/collections">Abrir laboratório de coleções</Link>
      </Section>
    </RecipeAppearance>
  );
}

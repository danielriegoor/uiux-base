import type { KanbanMoveIntent } from "uiux-base/kanban";

export type DemoCard = {
  id: string;
  label: string;
  note: string;
  disabled?: boolean;
};

export type DemoColumn = {
  id: string;
  label: string;
  cards: DemoCard[];
  disabled?: boolean;
};

function numberedCards(prefix: string, label: string, note: string, count: number): DemoCard[] {
  return Array.from({ length: count }, (_, index) => ({
    id: prefix + "-" + (index + 1),
    label: label + " " + String(index + 1).padStart(2, "0"),
    note
  }));
}

export const sampleColumns: DemoColumn[] = [
  {
    id: "prepare",
    label: "Preparar",
    cards: [
      { id: "plano", label: "Plano de amostra", note: "Distribuir os próximos passos." },
      {
        id: "revisao-longa",
        label: "Revisão de referências com título longo e contexto para a próxima pessoa",
        note: "A descrição pode quebrar em múltiplas linhas sem ocultar as ações."
      },
      { id: "fixo", label: "Referência fixa", note: "Este cartão permanece nesta coluna.", disabled: true },
      ...numberedCards("preparo", "Material de preparo", "Amostra para organizar.", 5),
      { id: "ultimo-preparo", label: "Último item de preparo", note: "Deve ficar acessível ao fim da rolagem." }
    ]
  },
  {
    id: "work",
    label: "Em curso",
    cards: numberedCards("curso", "Material em curso", "Amostra em revisão.", 9)
  },
  {
    id: "done",
    label: "Concluído",
    cards: numberedCards("concluido", "Material concluído", "Amostra disponível para consulta.", 8)
  },
  {
    id: "archive",
    label: "Arquivo bloqueado",
    disabled: true,
    cards: [{ id: "arquivo-fixo", label: "Referência de arquivo", note: "Esta coluna não recebe movimentos." }]
  }
];

export const sampleOrder: DemoCard[] = [
  { id: "brief", label: "Resumo neutro", note: "Abertura da coleção." },
  { id: "collect", label: "Coleta ilustrativa", note: "Referências para consulta." },
  { id: "presentation", label: "Apresentação sintética", note: "Composição demonstrativa." },
  { id: "library", label: "Índice não reordenável", note: "Ação desabilitada nesta amostra.", disabled: true }
];

export function applyLocalMove(columns: DemoColumn[], intent: KanbanMoveIntent) {
  const source = columns.find((column) => column.id === intent.from.columnId);
  const target = columns.find((column) => column.id === intent.to.columnId);
  const card = source?.cards[intent.from.index];

  if (!source || source.disabled || !target || target.disabled || !card || card.disabled || card.id !== intent.cardId) return columns;
  if (!Number.isSafeInteger(intent.to.index) || intent.to.index < 0 || intent.to.index > target.cards.length) return columns;
  if (source.id === target.id && intent.from.index === intent.to.index) return columns;

  return columns.map((column) => {
    if (column.id !== source.id && column.id !== target.id) return column;
    const cards = column.cards.filter((item) => item.id !== card.id);
    if (column.id === target.id) cards.splice(intent.to.index, 0, card);
    return { ...column, cards };
  });
}

type RecordStatus = "active" | "review" | "archived";

export type CollectionRecord = Readonly<{
  id: string;
  title: string;
  status: RecordStatus;
  owner: string;
  priority: number;
  index: string;
}>;

export const statusLabels: Record<RecordStatus, string> = {
  active: "Ativo",
  review: "Em revisão",
  archived: "Arquivado"
};

export type CollectionQuery = {
  q: string;
  status: RecordStatus | "all";
  view: "table" | "cards";
  page: number;
  size: number;
  sort: "" | "title.asc" | "title.desc" | "priority.asc" | "priority.desc";
};

export const pageSizes = [5, 10, 20];
const queryDefaults: CollectionQuery = { q: "", status: "all", view: "table", page: 1, size: 5, sort: "" };
const indexedRecords: CollectionRecord[] = [
  { id: "c01", title: "Matriz de leitura", status: "active", owner: "Equipe de catálogo", priority: 2, index: "organização referências" },
  { id: "c02", title: "Quadro de referências", status: "archived", owner: "Equipe de pesquisa", priority: 4, index: "arquivos fontes" },
  { id: "c03", title: "Revisão do roteiro", status: "review", owner: "Equipe editorial", priority: 1, index: "briefing notas" },
  { id: "c04", title: "Gravação de amostra", status: "active", owner: "Equipe de produção", priority: 3, index: "captação áudio" },
  { id: "c05", title: "Ajuste de texto", status: "review", owner: "Equipe editorial", priority: 2, index: "escrita notas" },
  { id: "c06", title: "Seleção de cenas", status: "active", owner: "Equipe de produção", priority: 1, index: "montagem vídeo" },
  ...Array.from({ length: 12 }, (_, index): CollectionRecord => ({
    id: "c" + String(index + 7).padStart(2, "0"),
    title: "Arquivo de amostra " + String(index + 1).padStart(2, "0"),
    status: index % 3 === 0 ? "active" : index % 3 === 1 ? "review" : "archived",
    owner: "Equipe de acervo",
    priority: 2 + index % 3,
    index: "coleção sintética"
  }))
];

export function readQuery(params: URLSearchParams): CollectionQuery {
  const page = Number(params.get("page"));
  const size = Number(params.get("size"));
  const status = params.get("status");
  const sort = params.get("sort");

  return {
    q: params.get("q")?.trim() ?? "",
    status: status === "active" || status === "review" || status === "archived" ? status : "all",
    view: params.get("view") === "cards" ? "cards" : "table",
    page: Number.isSafeInteger(page) && page > 0 ? page : queryDefaults.page,
    size: pageSizes.includes(size) ? size : queryDefaults.size,
    sort: sort === "title.asc" || sort === "title.desc" || sort === "priority.asc" || sort === "priority.desc"
      ? sort
      : queryDefaults.sort
  };
}

export function writeQuery(params: URLSearchParams, query: CollectionQuery) {
  const next = new URLSearchParams(params);

  for (const key of Object.keys(queryDefaults) as (keyof CollectionQuery)[]) {
    const value = query[key];
    if (value === queryDefaults[key]) next.delete(key);
    else next.set(key, String(value));
  }

  return next;
}

function normalizeSearch(value: string) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("pt-BR");
}

export function readFixturePage(query: CollectionQuery) {
  const needle = normalizeSearch(query.q);
  const matched = indexedRecords.filter((record) =>
    (query.status === "all" || record.status === query.status) &&
    normalizeSearch([record.title, record.owner, record.index].join(" ")).includes(needle)
  );

  if (query.sort) {
    const [field, direction] = query.sort.split(".");
    const factor = direction === "desc" ? -1 : 1;
    matched.sort((left, right) => factor * (field === "priority"
      ? left.priority - right.priority
      : left.title.localeCompare(right.title, "pt-BR")));
  }

  const totalRows = matched.length;
  const pageCount = Math.max(1, Math.ceil(totalRows / query.size));
  const page = Math.min(query.page, pageCount);
  const offset = (page - 1) * query.size;

  return { page, pageCount, totalRows, rows: matched.slice(offset, offset + query.size) };
}

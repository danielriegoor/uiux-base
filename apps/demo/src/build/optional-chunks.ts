import type { Plugin } from "vite";

type FeatureChunk = {
  fileName: string;
  imports: readonly string[];
  moduleIds: readonly string[];
  isEntry?: boolean;
};

export function assertOptionalFeatureChunks(chunks: readonly FeatureChunk[]) {
  const byName = new Map(chunks.map((chunk) => [chunk.fileName, chunk]));
  const ids = (chunk: FeatureChunk) => chunk.moduleIds.map((id) => id.replaceAll("\\", "/"));
  const hasDnd = (chunk: FeatureChunk) => ids(chunk).some((id) => id.includes("/@dnd-kit/"));
  const hasForms = (chunk: FeatureChunk) => ids(chunk).some((id) => id.includes("/react-hook-form/") || id.includes("/zod/"));
  const hasQuery = (chunk: FeatureChunk) => ids(chunk).some((id) => /\/@tanstack\/(react-query|query-core)\//.test(id));
  const hasMedia = (chunk: FeatureChunk) => ids(chunk).some((id) =>
    id.includes("/packages/ui/src/media/") || id.includes("/packages/ui/dist/media.js") || id.includes("/node_modules/uiux-base/dist/media.js"));
  function closure(entry: FeatureChunk) {
    const found = new Set<FeatureChunk>();
    function visit(chunk: FeatureChunk | undefined) {
      if (!chunk || found.has(chunk)) return;
      found.add(chunk);
      for (const name of chunk.imports) visit(byName.get(name));
    }
    visit(entry);
    return [...found];
  }

  const initial = chunks.filter((chunk) => chunk.isEntry).flatMap(closure);
  if (initial.some((chunk) => hasDnd(chunk) || hasForms(chunk) || hasQuery(chunk) || hasMedia(chunk))) {
    throw new Error("A rota inicial do demo carrega código de uma feature opcional.");
  }
  for (const chunk of chunks) {
    if (ids(chunk).some((id) => id.endsWith("/patterns/forms/FormsLab.tsx")) && closure(chunk).some(hasDnd)) {
      throw new Error("O formulário do demo carrega dnd-kit pelo vendor compartilhado.");
    }
    if (ids(chunk).some((id) => id.endsWith("/patterns/kanban/KanbanLab.tsx")) && closure(chunk).some(hasForms)) {
      throw new Error("O Kanban do demo carrega adapters de formulário pelo vendor compartilhado.");
    }
    if (ids(chunk).some((id) => id.endsWith("/patterns/forms/FormsLab.tsx")) && closure(chunk).some(hasQuery)) {
      throw new Error("O formulário do demo carrega Query pelo vendor compartilhado.");
    }
    if (ids(chunk).some((id) => id.endsWith("/patterns/kanban/KanbanLab.tsx")) && closure(chunk).some(hasQuery)) {
      throw new Error("O Kanban do demo carrega Query pelo vendor compartilhado.");
    }
    if (ids(chunk).some((id) => id.endsWith("/patterns/state/StateLab.tsx")) && closure(chunk).some((item) => hasForms(item) || hasDnd(item))) {
      throw new Error("A receita de estado do demo carrega outra feature opcional pelo vendor compartilhado.");
    }
    for (const [path, label] of [
      ["forms/FormsLab", "O formulário"], ["kanban/KanbanLab", "O Kanban"], ["state/StateLab", "A receita de estado"]
    ]) {
      if (ids(chunk).some((id) => id.endsWith(`/patterns/${path}.tsx`)) && closure(chunk).some(hasMedia)) {
        throw new Error(`${label} do demo carrega mídia opcional pelo código compartilhado.`);
      }
    }
    if (ids(chunk).some((id) => id.endsWith("/patterns/media/MediaLab.tsx")) && closure(chunk).some((item) => hasForms(item) || hasDnd(item) || hasQuery(item))) {
      throw new Error("A rota de mídia do demo carrega outra feature opcional pelo código compartilhado.");
    }
    if (ids(chunk).some((id) => ["/catalog/CatalogPage.tsx", "/recipes/CommercialRecipe.tsx", "/recipes/TechnologyRecipe.tsx"].some((path) => id.endsWith(path))) &&
        closure(chunk).some((item) => hasForms(item) || hasDnd(item) || hasQuery(item) || hasMedia(item))) {
      throw new Error("O catálogo ou receita core carrega uma feature opcional que não usa.");
    }
    if (ids(chunk).some((id) => id.endsWith("/recipes/OperationalRecipe.tsx")) && closure(chunk).some((item) => hasForms(item) || hasQuery(item) || hasMedia(item))) {
      throw new Error("A receita operacional carrega outra feature opcional além de Kanban.");
    }
    if (ids(chunk).some((id) => id.endsWith("/recipes/EditorialRecipe.tsx")) && closure(chunk).some((item) => hasForms(item) || hasQuery(item) || hasDnd(item))) {
      throw new Error("A receita editorial carrega outra feature opcional além de mídia.");
    }
  }
}

export function guardOptionalFeatureChunks(): Plugin {
  return {
    name: "verify-demo-optional-chunks",
    apply: "build",
    generateBundle(_options, bundle) {
      assertOptionalFeatureChunks(Object.values(bundle)
        .filter((item) => item.type === "chunk")
        .map((chunk) => ({ fileName: chunk.fileName, imports: chunk.imports, moduleIds: Object.keys(chunk.modules), isEntry: chunk.isEntry })));
    }
  };
}

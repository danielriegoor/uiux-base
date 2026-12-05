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
  if (initial.some((chunk) => hasDnd(chunk) || hasForms(chunk))) {
    throw new Error("A rota inicial do demo carrega código de uma feature opcional.");
  }
  for (const chunk of chunks) {
    if (ids(chunk).some((id) => id.endsWith("/patterns/forms/FormsLab.tsx")) && closure(chunk).some(hasDnd)) {
      throw new Error("O formulário do demo carrega dnd-kit pelo vendor compartilhado.");
    }
    if (ids(chunk).some((id) => id.endsWith("/patterns/kanban/KanbanLab.tsx")) && closure(chunk).some(hasForms)) {
      throw new Error("O Kanban do demo carrega adapters de formulário pelo vendor compartilhado.");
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

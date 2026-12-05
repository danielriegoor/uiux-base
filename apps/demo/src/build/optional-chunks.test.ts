import { describe, expect, it } from "vitest";
import { assertOptionalFeatureChunks } from "./optional-chunks";

const entry = { fileName: "index.js", imports: [], isEntry: true, moduleIds: ["/src/main.tsx"] };
const forms = { fileName: "forms.js", imports: ["shared.js"], moduleIds: ["/src/patterns/forms/FormsLab.tsx"] };
const kanban = { fileName: "kanban.js", imports: ["shared.js"], moduleIds: ["/src/patterns/kanban/KanbanLab.tsx"] };
const shared = { fileName: "shared.js", imports: [], moduleIds: ["/node_modules/react-hook-form/index.js", "/node_modules/@dnd-kit/core/index.js"] };

describe("carga opcional do demo compilado", () => {
  it("recusa o vendor comum que faz o formulário carregar dnd-kit", () => {
    expect(() => assertOptionalFeatureChunks([entry, forms, kanban, shared])).toThrow(/formulário.*dnd-kit/);
  });

  it("aceita features separadas e recusa preload inicial de uma delas", () => {
    const graph = [entry,
      { ...forms, imports: ["forms-vendor.js"] },
      { ...kanban, imports: ["kanban-vendor.js"] },
      { ...shared, fileName: "forms-vendor.js", moduleIds: ["/node_modules/zod/index.js"] },
      { ...shared, fileName: "kanban-vendor.js", moduleIds: ["/node_modules/@dnd-kit/core/index.js"] }
    ];
    expect(() => assertOptionalFeatureChunks(graph)).not.toThrow();
    expect(() => assertOptionalFeatureChunks([{ ...entry, imports: ["kanban-vendor.js"] }, ...graph.slice(1)])).toThrow(/inicial/);
  });

  it.each(["react-query", "query-core"])("recusa %s no carregamento inicial e no formulário", (dependency) => {
    const query = { fileName: "query.js", imports: [], moduleIds: [`/node_modules/@tanstack/${dependency}/index.js`] };
    expect(() => assertOptionalFeatureChunks([{ ...entry, imports: [query.fileName] }, query])).toThrow(/inicial/);
    expect(() => assertOptionalFeatureChunks([entry, { ...forms, imports: [query.fileName] }, query])).toThrow(/formulário.*Query/);
  });

  it("isola a receita de estado dos adapters de formulário e Kanban", () => {
    const state = { fileName: "state.js", imports: ["state-vendor.js"], moduleIds: ["/src/patterns/state/StateLab.tsx"] };
    const query = { fileName: "state-vendor.js", imports: [], moduleIds: ["/node_modules/@tanstack/react-query/index.js"] };
    expect(() => assertOptionalFeatureChunks([entry, state, query])).not.toThrow();
    expect(() => assertOptionalFeatureChunks([entry, { ...kanban, imports: [query.fileName] }, query])).toThrow(/Kanban.*Query/);
    expect(() => assertOptionalFeatureChunks([entry, { ...state, imports: [shared.fileName] }, shared])).toThrow(/estado.*feature/);
  });

  it("mantém o runtime opcional de mídia fora do inicial e de outras rotas", () => {
    const media = { fileName: "media-runtime.js", imports: [], moduleIds: ["/packages/ui/dist/media.js"] };
    expect(() => assertOptionalFeatureChunks([{ ...entry, imports: [media.fileName] }, media])).toThrow(/inicial/);
    expect(() => assertOptionalFeatureChunks([entry, { ...forms, imports: [media.fileName] }, media])).toThrow(/formulário.*mídia/);
  });

  it("isola a rota de mídia sem excluir o MediaFrame básico do core", () => {
    const media = { fileName: "media-runtime.js", imports: [], moduleIds: ["/packages/ui/dist/media.js"] };
    const frame = { fileName: "frame.js", imports: [], moduleIds: ["/packages/ui/dist/MediaFrame-shared.js"] };
    const lab = { fileName: "media-lab.js", imports: [media.fileName, frame.fileName], moduleIds: ["/src/patterns/media/MediaLab.tsx"] };
    const query = { fileName: "query.js", imports: [], moduleIds: ["/node_modules/@tanstack/react-query/index.js"] };
    expect(() => assertOptionalFeatureChunks([{ ...entry, imports: [frame.fileName] }, lab, media, frame])).not.toThrow();
    expect(() => assertOptionalFeatureChunks([entry, { ...lab, imports: [query.fileName] }, query])).toThrow(/mídia.*feature/);
  });
});

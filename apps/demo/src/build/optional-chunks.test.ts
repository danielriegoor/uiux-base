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
});

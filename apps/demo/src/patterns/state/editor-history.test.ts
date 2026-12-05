import { describe, expect, it } from "vitest";
import { createEditorHistory, editorHistory } from "./editor-history";

describe("histórico local do documento", () => {
  it("agrupa digitação no mesmo campo e quebra o grupo ao sair do controle", () => {
    const initial = createEditorHistory({ title: "Início", body: "Texto" });
    const first = editorHistory(initial, { type: "edit", field: "title", value: "R" });
    const second = editorHistory(first, { type: "edit", field: "title", value: "Rascunho" });
    const end = editorHistory(second, { type: "end-group" });
    const third = editorHistory(end, { type: "edit", field: "title", value: "Final" });

    const previous = editorHistory(third, { type: "undo" });
    expect(previous.present.title).toBe("Rascunho");
    expect(editorHistory(previous, { type: "undo" }).present).toEqual(initial.present);
    expect(editorHistory(previous, { type: "redo" }).present.title).toBe("Final");
  });

  it("limpa redo após uma edição diferente e reinicia histórico por documento", () => {
    const initial = createEditorHistory({ title: "A", body: "Corpo" });
    const edited = editorHistory(initial, { type: "edit", field: "body", value: "Outra versão" });
    const undone = editorHistory(edited, { type: "undo" });
    expect(undone.future).toHaveLength(1);
    const changed = editorHistory(undone, { type: "edit", field: "title", value: "Novo título" });
    expect(changed.future).toHaveLength(0);
    const reset = editorHistory(changed, { type: "reset", draft: { title: "B", body: "Outro documento" } });
    expect(reset).toEqual({ past: [], present: { title: "B", body: "Outro documento" }, future: [], group: null });
  });
});

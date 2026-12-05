import type { DocumentDraft } from "./document-adapter";

export type DocumentField = keyof DocumentDraft;
export type EditorHistory = {
  past: DocumentDraft[];
  present: DocumentDraft;
  future: DocumentDraft[];
  group: DocumentField | null;
};

export type HistoryAction =
  | { type: "edit"; field: DocumentField; value: string }
  | { type: "reset"; draft: DocumentDraft }
  | { type: "end-group" | "undo" | "redo" };

export function createEditorHistory(draft: DocumentDraft): EditorHistory {
  return { past: [], present: { ...draft }, future: [], group: null };
}

export function editorHistory(state: EditorHistory, action: HistoryAction): EditorHistory {
  if (action.type === "reset") return createEditorHistory(action.draft);
  if (action.type === "end-group") return state.group === null ? state : { ...state, group: null };
  if (action.type === "edit") {
    if (state.present[action.field] === action.value) return state;
    return {
      past: action.field === state.group ? state.past : [...state.past, state.present],
      present: { ...state.present, [action.field]: action.value },
      future: [],
      group: action.field
    };
  }
  if (action.type === "undo") {
    const present = state.past.at(-1);
    if (present) return { past: state.past.slice(0, -1), present, future: [state.present, ...state.future], group: null };
  }
  if (action.type === "redo") {
    const [present, ...future] = state.future;
    if (present) return { past: [...state.past, state.present], present, future, group: null };
  }
  return state;
}

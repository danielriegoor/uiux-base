import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { documentKey, type DocumentAdapter, type DocumentCommand, type DocumentDraft, type DocumentRef, type DocumentResult, type DocumentSnapshot } from "./document-adapter";
import { createEditorHistory, editorHistory, type DocumentField, type EditorHistory, type HistoryAction } from "./editor-history";

export type DocumentEditorPhase = "loading" | "dirty" | "saving" | "saved" | "validation-error" | "conflict" | "error" | "uncertain";
export type DocumentEditorActivity = DocumentCommand["kind"] | "readback" | "replay";

export type DocumentEditorView = {
  document?: DocumentSnapshot;
  draft?: DocumentDraft;
  phase: DocumentEditorPhase;
  reading: boolean;
  dirty: boolean;
  message?: string;
  readError?: string;
  publishReceipt?: { intentId: string; revision: number };
  operationKind?: DocumentCommand["kind"];
  pendingActivity?: DocumentEditorActivity;
  canUndo: boolean;
  canRedo: boolean;
  canSave: boolean;
  canRestore: boolean;
  canPublish: boolean;
  canReload: boolean;
  edit: (field: DocumentField, value: string) => void;
  endEditGroup: () => void;
  undo: () => void;
  redo: () => void;
  save: () => Promise<void>;
  restore: (revision: number) => Promise<void>;
  publish: () => Promise<void>;
  reload: () => Promise<void>;
  retryRead: () => Promise<void>;
  readback: () => Promise<void>;
  replay: () => Promise<void>;
};

type Operation =
  | { status: "saving"; command: DocumentCommand; activity: DocumentEditorActivity }
  | { status: "uncertain"; command: DocumentCommand; message: string }
  | { status: "validation-error" | "conflict" | "error"; message: string };

type EditorSnapshot = {
  document?: DocumentSnapshot;
  history?: EditorHistory;
  operation?: Operation;
  publishReceipt?: { intentId: string; revision: number };
  reading: boolean;
  readError?: string;
};

type EditorCommand = { kind: "save" | "publish" } | { kind: "restore"; revision: number };

const emptySnapshot: EditorSnapshot = { reading: false };
const conflictMessage = "A revisão mudou. Seu rascunho foi preservado.";
const uncertainMessage = "A operação ainda não foi confirmada. Consulte o recibo ou repita a mesma intenção.";
let nextIntent = 0;

function isDirty({ document, history }: EditorSnapshot) {
  return Boolean(document && history && (
    document.draft.title !== history.present.title || document.draft.body !== history.present.body
  ));
}

function preventsNewWrite(snapshot: EditorSnapshot) {
  return snapshot.reading || Boolean(snapshot.readError) ||
    snapshot.operation?.status === "saving" || snapshot.operation?.status === "uncertain" || snapshot.operation?.status === "conflict";
}

export function createDocumentEditorSession(adapter: DocumentAdapter) {
  const snapshots = new Map<string, EditorSnapshot>();
  const listeners = new Map<string, Set<() => void>>();
  const reads = new Map<string, symbol>();
  const writes = new Map<string, Promise<void>>();

  function getSnapshot(key: string) {
    return snapshots.get(key) ?? emptySnapshot;
  }

  function update(key: string, snapshot: EditorSnapshot) {
    snapshots.set(key, snapshot);
    listeners.get(key)?.forEach((listener) => listener());
  }

  function subscribe(key: string, listener: () => void) {
    const current = listeners.get(key) ?? new Set<() => void>();
    current.add(listener);
    listeners.set(key, current);
    return () => {
      current.delete(listener);
      if (!current.size) listeners.delete(key);
    };
  }

  async function read(ref: DocumentRef, signal: AbortSignal, discard = false) {
    const key = documentKey(ref);
    const initial = getSnapshot(key);
    if (signal.aborted || initial.operation?.status === "uncertain" || (discard && initial.operation?.status === "saving")) return;

    const generation = Symbol();
    reads.set(key, generation);
    update(key, { ...initial, reading: true, readError: undefined });

    function finishReading() {
      if (reads.get(key) !== generation) return;
      reads.delete(key);
      const current = getSnapshot(key);
      if (current.reading) update(key, { ...current, reading: false });
    }

    signal.addEventListener("abort", finishReading, { once: true });
    try {
      const write = writes.get(key);
      if (write) await write;
      if (signal.aborted || reads.get(key) !== generation || getSnapshot(key).operation?.status === "uncertain") return;

      const document = await adapter.read(ref, signal);
      if (signal.aborted || reads.get(key) !== generation) return;

      const current = getSnapshot(key);
      if (current.document && document.revision < current.document.revision) return;
      if (!discard && document.revision === current.document?.revision) return;

      if (!discard && isDirty(current)) {
        update(key, { ...current, operation: { status: "conflict", message: conflictMessage } });
      } else {
        update(key, { ...current, document, history: createEditorHistory(document.draft), operation: undefined });
      }
    } catch (error) {
      if (!signal.aborted && reads.get(key) === generation) {
        update(key, { ...getSnapshot(key), readError: error instanceof Error ? error.message : "Não foi possível carregar o documento." });
      }
    } finally {
      signal.removeEventListener("abort", finishReading);
      finishReading();
    }
  }

  function edit(ref: DocumentRef, action: HistoryAction) {
    const key = documentKey(ref);
    const current = getSnapshot(key);
    if (!current.history) return;
    const history = editorHistory(current.history, action);
    if (history !== current.history) update(key, { ...current, history });
  }

  function submit(command: DocumentCommand, activity: DocumentEditorActivity, send: () => Promise<DocumentResult | null>) {
    const key = documentKey(command);
    const unresolved: Operation = { status: "uncertain", command, message: uncertainMessage };
    const task = Promise.resolve().then(send).catch(() => null).then((result) => {
      const current = getSnapshot(key);
      writes.delete(key);

      if (!result || result.status === "uncertain") {
        update(key, { ...current, operation: result ? { ...unresolved, message: result.message } : unresolved });
        return;
      }
      if (result.status !== "applied") {
        update(key, { ...current, operation: { status: result.status, message: result.message } });
        return;
      }
      const { receipt } = result;
      if (receipt.kind === "publish") {
        const { intentId, revision } = receipt;
        update(key, { ...current, operation: undefined, publishReceipt: { intentId, revision } });
        return;
      }
      const document = receipt.document;
      const history = receipt.kind === "restore" && !isDirty(current) ? createEditorHistory(document.draft) : current.history;
      update(key, { ...current, document, history, operation: undefined });
    });

    writes.set(key, task);
    update(key, { ...getSnapshot(key), operation: { status: "saving", command, activity } });
    return task;
  }

  async function execute(ref: DocumentRef, request: EditorCommand, automatic = false) {
    const snapshot = getSnapshot(documentKey(ref));
    const { document, history } = snapshot;
    if (!document || !history || preventsNewWrite(snapshot) || (automatic && snapshot.operation)) return;

    const dirty = isDirty(snapshot);
    if (request.kind === "save" ? !dirty : dirty) return;
    if (request.kind === "restore" && !document.versions.some(({ revision }) => revision === request.revision && revision !== document.revision)) return;

    const base = { ...ref, expectedRevision: document.revision, intentId: `local-${++nextIntent}` };
    const command: DocumentCommand = request.kind === "save"
      ? { ...base, kind: "save", draft: { ...history.present } }
      : { ...base, kind: request.kind, revision: request.kind === "restore" ? request.revision : document.revision };
    await submit(command, command.kind, () => adapter.apply(command));
  }

  async function recover(ref: DocumentRef, mode: "readback" | "replay") {
    const operation = getSnapshot(documentKey(ref)).operation;
    if (operation?.status !== "uncertain") return;
    await submit(operation.command, mode, () => mode === "readback" ? adapter.readReceipt(operation.command) : adapter.apply(operation.command));
  }

  return { edit, execute, getSnapshot, read, recover, subscribe };
}

export type DocumentEditorSession = ReturnType<typeof createDocumentEditorSession>;

export function useDocumentEditor({ session, accountId, documentId, autosaveMs = false }: DocumentRef & {
  session: DocumentEditorSession;
  autosaveMs?: number | false;
}): DocumentEditorView {
  const ref = useMemo(() => ({ accountId, documentId }), [accountId, documentId]);
  const key = documentKey(ref);
  const readController = useRef<AbortController | null>(null);
  const subscribe = useCallback((listener: () => void) => session.subscribe(key, listener), [key, session]);
  const snapshot = useSyncExternalStore(subscribe, () => session.getSnapshot(key), () => emptySnapshot);
  const { document, history, operation, reading, readError } = snapshot;
  const draft = history?.present;
  const dirty = isDirty(snapshot);
  const canWrite = Boolean(document && history) && !preventsNewWrite(snapshot);
  const canAutosave = canWrite && dirty && operation === undefined && autosaveMs !== false;
  const canReload = !reading && operation?.status !== "saving" && operation?.status !== "uncertain";
  const phase = operation?.status ?? (readError ? "error" : !document ? "loading" : dirty ? "dirty" : "saved");

  useEffect(() => {
    const controller = new AbortController();
    readController.current = controller;
    void session.read(ref, controller.signal);
    return () => controller.abort();
  }, [ref, session]);

  useEffect(() => {
    if (!canAutosave) return;
    const timer = setTimeout(() => { void session.execute(ref, { kind: "save" }, true); }, Number(autosaveMs));
    return () => clearTimeout(timer);
  }, [autosaveMs, canAutosave, draft, ref, session]);

  async function readAgain(discard: boolean) {
    const signal = readController.current?.signal;
    if (signal && canReload) await session.read(ref, signal, discard);
  }

  return {
    document, draft, phase, reading, dirty, canReload, readError,
    message: operation && "message" in operation ? operation.message : readError,
    operationKind: operation && "command" in operation ? operation.command.kind : undefined,
    pendingActivity: operation?.status === "saving" ? operation.activity : undefined,
    publishReceipt: snapshot.publishReceipt,
    canUndo: Boolean(history?.past.length),
    canRedo: Boolean(history?.future.length),
    canSave: canWrite && dirty,
    canRestore: canWrite && !dirty && Boolean(document && document.versions.length > 1),
    canPublish: canWrite && !dirty,
    edit: (field, value) => session.edit(ref, { type: "edit", field, value }),
    endEditGroup: () => session.edit(ref, { type: "end-group" }),
    undo: () => session.edit(ref, { type: "undo" }),
    redo: () => session.edit(ref, { type: "redo" }),
    save: () => session.execute(ref, { kind: "save" }),
    restore: (revision) => session.execute(ref, { kind: "restore", revision }),
    publish: () => session.execute(ref, { kind: "publish" }),
    reload: () => readAgain(true),
    retryRead: () => readAgain(false),
    readback: () => session.recover(ref, "readback"),
    replay: () => session.recover(ref, "replay")
  };
}

export type DocumentRef = { accountId: string; documentId: string };
export type DocumentDraft = { title: string; body: string };
export type DocumentSeed = DocumentRef & DocumentDraft;
export type DocumentVersion = { revision: number; draft: DocumentDraft };
export type DocumentSnapshot = DocumentRef & DocumentVersion & { versions: DocumentVersion[] };

export type DocumentCommand = DocumentRef & { intentId: string; expectedRevision: number } & (
  | { kind: "save"; draft: DocumentDraft }
  | { kind: "restore" | "publish"; revision: number }
);

export type DocumentReceipt = {
  intentId: string;
  kind: DocumentCommand["kind"];
  revision: number;
  document: DocumentSnapshot;
};

export type DocumentResult =
  | { status: "applied"; receipt: DocumentReceipt }
  | { status: "conflict"; code: 409; document: DocumentSnapshot; message: string }
  | { status: "validation-error"; message: string }
  | { status: "error"; message: string }
  | { status: "uncertain"; message: string };

export type DocumentFault = "error" | "timeout-after-commit";

export type DocumentAdapter = {
  read: (ref: DocumentRef, signal?: AbortSignal) => Promise<DocumentSnapshot>;
  apply: (command: DocumentCommand) => Promise<DocumentResult>;
  readReceipt: (command: DocumentCommand) => Promise<DocumentResult | null>;
};

type DemoDocumentOptions = {
  beforeRead?: (ref: DocumentRef, signal?: AbortSignal) => void | Promise<void>;
  beforeApply?: (command: DocumentCommand) => void | Promise<void>;
  afterApply?: (command: DocumentCommand, result: DocumentResult) => void | Promise<void>;
};

export function documentKey(ref: DocumentRef) {
  return JSON.stringify([ref.accountId, ref.documentId]);
}

function commandIdentity(command: DocumentCommand) {
  return JSON.stringify([command.accountId, command.documentId, command.intentId]);
}

function commandFingerprint(command: DocumentCommand) {
  const payload = command.kind === "save" ? [command.draft.title, command.draft.body] : [command.revision];
  return JSON.stringify([command.kind, command.expectedRevision, payload]);
}

export function createDocumentAdapter(seeds: readonly DocumentSeed[], options: DemoDocumentOptions = {}): DocumentAdapter & {
  setNextFault: (ref: DocumentRef, fault: DocumentFault) => void;
} {
  const documents = new Map<string, DocumentSnapshot>(seeds.map(({ accountId, documentId, title, body }) => {
    const ref = { accountId, documentId };
    const version = { revision: 1, draft: { title, body } };
    return [documentKey(ref), { ...ref, ...version, versions: [version] }];
  }));
  const receipts = new Map<string, { fingerprint: string; result: DocumentResult }>();
  const nextFaults = new Map<string, DocumentFault>();

  function readRecordedResult(command: DocumentCommand): DocumentResult | null {
    const previous = receipts.get(commandIdentity(command));
    if (!previous) return null;
    if (previous.fingerprint !== commandFingerprint(command)) {
      return { status: "validation-error", message: "Esta intenção já pertence a outro comando." };
    }
    return previous.result;
  }

  function commit(command: DocumentCommand): DocumentResult {
    const document = documents.get(documentKey(command));
    if (!document) return { status: "validation-error", message: "Documento indisponível nesta conta." };
    if (command.expectedRevision !== document.revision) {
      return { status: "conflict", code: 409, document, message: "A revisão mudou. Confira a versão atual antes de continuar." };
    }

    if (command.kind === "publish") {
      if (command.revision !== document.revision) return { status: "validation-error", message: "Selecione a revisão atual para publicar." };
      return { status: "applied", receipt: { intentId: command.intentId, kind: command.kind, revision: document.revision, document } };
    }

    const draft = command.kind === "save" ? command.draft : document.versions.find(({ revision }) => revision === command.revision)?.draft;
    if (!draft) return { status: "validation-error", message: "Revisão indisponível para restaurar." };
    if (!draft.title.trim()) return { status: "validation-error", message: "Informe um título para salvar o documento." };

    const version = { revision: document.revision + 1, draft };
    const next = { ...document, ...version, versions: [...document.versions, version] };
    documents.set(documentKey(command), next);
    return { status: "applied", receipt: { intentId: command.intentId, kind: command.kind, revision: next.revision, document: next } };
  }

  return {
    async read(ref, signal) {
      signal?.throwIfAborted();
      await options.beforeRead?.(ref, signal);
      signal?.throwIfAborted();
      const document = documents.get(documentKey(ref));
      if (!document) throw new Error("Documento indisponível");
      return structuredClone(document);
    },
    async apply(input) {
      const command = structuredClone(input);
      const key = documentKey(command);
      const fault = nextFaults.get(key);
      nextFaults.delete(key);
      await options.beforeApply?.(structuredClone(command));
      const recorded = readRecordedResult(command);
      if (recorded) return structuredClone(recorded);
      if (fault === "error") return { status: "error", message: "A operação falhou antes de ser aplicada." };

      const result = commit(command);
      receipts.set(commandIdentity(command), { fingerprint: commandFingerprint(command), result });

      // The adapter commits and records the receipt before waiting for delivery.
      await options.afterApply?.(structuredClone(command), structuredClone(result));
      if (fault === "timeout-after-commit" && result.status === "applied") {
        return { status: "uncertain", message: "A confirmação não chegou. Consulte a tentativa antes de escrever novamente." };
      }
      return structuredClone(result);
    },
    async readReceipt(command) { return structuredClone(readRecordedResult(command)); },
    setNextFault(ref, fault) { nextFaults.set(documentKey(ref), fault); }
  };
}

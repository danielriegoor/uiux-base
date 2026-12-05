import { useEffect, useId, useRef, useState } from "react";
import { Button, Card, CardBody, CardDescription, CardHeader, CardTitle, ErrorState, Field, Input, LoadingState, Textarea } from "uiux-base";
import type { createDocumentAdapter, DocumentFault } from "./document-adapter";
import { type createDocumentEditorSession, useDocumentEditor } from "./useDocumentEditor";

type EditorRecipeProps = {
  accountId: string;
  adapter: ReturnType<typeof createDocumentAdapter>;
  autosaveMs?: number;
  documentId: string;
  onSelectDocument: (id: string) => void;
  session: ReturnType<typeof createDocumentEditorSession>;
};

const phaseLabels = {
  loading: "Carregando documento…",
  dirty: "Rascunho com alterações por salvar.",
  saving: "Salvando revisão…",
  saved: "Revisão salva no simulador.",
  "validation-error": "Revise os campos do documento.",
  conflict: "Conflito de revisão. Rascunho preservado.",
  error: "Falha na operação simulada.",
  uncertain: "Resultado incerto. Consulte o simulador para conferir a intenção."
};
const operationLabels = {
  save: "Salvando revisão…",
  restore: "Restaurando revisão como nova versão…",
  publish: "Simulando publicação…"
};

const wrapButton = "h-auto min-h-11 max-w-full whitespace-normal py-2";

export function EditorRecipe({ accountId, adapter, autosaveMs = 1500, documentId, onSelectDocument, session }: EditorRecipeProps) {
  const headingId = useId();
  const previewId = useId();
  const titleControl = useRef<HTMLInputElement>(null);
  const recoveringFrom = useRef<{ key: string; button: HTMLButtonElement } | null>(null);
  const concurrentSequence = useRef(0);
  const [autosave, setAutosave] = useState(false);
  const [previewSelection, setPreviewSelection] = useState("");
  const [recoveryActivity, setRecoveryActivity] = useState<{ key: string; label: string }>();
  const [simulationMessages, setSimulationMessages] = useState<Record<string, string>>({});
  const key = JSON.stringify([accountId, documentId]);
  const ref = { accountId, documentId };
  const editor = useDocumentEditor({ session, ...ref, autosaveMs: autosave ? autosaveMs : false });
  const { document, draft, phase, dirty } = editor;
  const validation = phase === "validation-error";
  const blocking = phase === "saving" || phase === "uncertain" || phase === "conflict";
  const pendingLabel = recoveryActivity?.key === key ? recoveryActivity.label : undefined;
  const phaseLabel = pendingLabel ?? (phase === "saving" && editor.operationKind ? operationLabels[editor.operationKind] : phaseLabels[phase]);

  useEffect(() => {
    const origin = recoveringFrom.current;
    if (!origin) return;
    if (origin.key !== key) {
      recoveringFrom.current = null;
      return;
    }
    const title = titleControl.current;
    if (!title || origin.button.isConnected) return;
    recoveringFrom.current = null;
    if (title.ownerDocument.activeElement === title.ownerDocument.body) title.focus();
  }, [key, phase, draft]);

  async function recover(button: HTMLButtonElement, action: () => void | Promise<void>, label?: string) {
    if (button === button.ownerDocument.activeElement) recoveringFrom.current = { key, button };
    const activity = label ? { key, label } : undefined;
    if (activity) setRecoveryActivity(activity);
    try {
      await action();
    } finally {
      if (activity) setRecoveryActivity((current) => current === activity ? undefined : current);
    }
  }

  function showSimulationMessage(message: string) {
    setSimulationMessages((current) => ({ ...current, [key]: message }));
  }

  function prepareFault(fault: DocumentFault) {
    adapter.setNextFault(ref, fault);
    showSimulationMessage(fault === "error" ? "Falha preparada para um comando deste documento." : "Timeout após a gravação preparado para um comando deste documento.");
  }

  async function createConcurrentRevision() {
    if (!document || blocking) return;
    showSimulationMessage("Criando revisão concorrente no simulador…");
    try {
      const result = await adapter.apply({
        ...ref,
        intentId: `${headingId}-concurrent-${++concurrentSequence.current}`,
        kind: "save",
        expectedRevision: document.revision,
        draft: { ...document.draft, body: `${document.draft.body}\nRevisão concorrente de amostra.` }
      });
      showSimulationMessage(result.status === "applied" ? `Revisão concorrente ${result.receipt.revision} criada no simulador.` : result.message);
    } catch {
      showSimulationMessage("Falha ao criar revisão concorrente no simulador.");
    }
  }

  return (
    <Card aria-labelledby={headingId} as="section" className="min-w-0">
      <CardHeader>
        <CardTitle id={headingId}>Editor de documentos</CardTitle>
        <CardDescription>Edite o rascunho e acompanhe a revisão mantida pelo simulador.</CardDescription>
      </CardHeader>
      <CardBody className="grid min-w-0 gap-4">
        <div className="flex min-w-0 flex-wrap items-end gap-3">
          <Field
            label="Documento de amostra"
            renderControl={(getControlProps) => (
              <select
                {...getControlProps()}
                className="h-11 w-full rounded-[var(--ui-radius-control,var(--radius-md,0.375rem))] border border-[color:var(--ui-border-control,var(--ui-border-strong))] bg-[var(--ui-surface-panel)] px-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-ring)]"
                onChange={(event) => onSelectDocument(event.currentTarget.value)}
                value={documentId}
              >
                <option value="brief">Planejamento</option>
                <option value="notes">Anotações</option>
              </select>
            )}
          />
          <label className="flex min-h-11 items-center gap-2 text-sm text-[var(--ui-text-body)]">
            <input checked={autosave} className="h-4 w-4 accent-[var(--ui-accent-solid)]" onChange={(event) => setAutosave(event.currentTarget.checked)} type="checkbox" />
            Salvar automaticamente
          </label>
        </div>
        {phase === "loading" ? <LoadingState title={phaseLabels.loading} /> : null}
        {editor.readError ? (
          <ErrorState
            action={(
              <Button
                aria-disabled={!editor.canReload}
                className={`${wrapButton} aria-disabled:cursor-not-allowed aria-disabled:opacity-50`}
                onClick={(event) => { if (editor.canReload) void recover(event.currentTarget, editor.retryRead, "Atualizando leitura do documento…"); }}
                variant="outline"
              >
                Tentar ler documento novamente
              </Button>
            )}
            description={editor.readError}
            title={draft ? "Falha ao atualizar a revisão. Rascunho preservado." : "Falha ao carregar documento."}
          />
        ) : null}
        {draft && document ? (
          <>
            <div className="grid min-w-0 gap-3">
              <Field
                error={validation && !draft.title.trim() ? "Preencha o título do documento." : undefined}
                label="Título do documento"
                renderControl={(getControlProps) => (
                  <Input {...getControlProps()}
                    onBlur={editor.endEditGroup}
                    onChange={(event) => editor.edit("title", event.currentTarget.value)}
                    ref={titleControl}
                    value={draft.title}
                  />
                )}
              />
              <Field
                label="Conteúdo do documento"
                renderControl={(getControlProps) => (
                  <Textarea {...getControlProps()}
                    className="min-h-28"
                    onBlur={editor.endEditGroup}
                    onChange={(event) => editor.edit("body", event.currentTarget.value)}
                    value={draft.body}
                  />
                )}
              />
              <div className="flex min-w-0 flex-wrap gap-2">
                <Button className={wrapButton} disabled={!editor.canUndo} onClick={editor.undo} variant="outline">Desfazer edição</Button>
                <Button className={wrapButton} disabled={!editor.canRedo} onClick={editor.redo} variant="outline">Refazer edição</Button>
                <Button aria-disabled={!editor.canSave} className={`${wrapButton} aria-disabled:cursor-not-allowed aria-disabled:opacity-50`} onClick={() => { if (editor.canSave) void editor.save(); }}>Salvar revisão</Button>
                <Button className={wrapButton} onClick={() => setPreviewSelection(key)} variant="outline">Preparar prévia</Button>
                <Button className={wrapButton} disabled={!editor.canPublish} onClick={() => { void editor.publish(); }} variant="outline">Simular publicação</Button>
              </div>
              <p aria-atomic="true" className="m-0 text-sm text-[var(--ui-text-body)]" role="status">
                {phaseLabel} Revisão confirmada: {document.revision}.
              </p>
              {editor.message && editor.message !== editor.readError ? <p className="m-0 wrap-anywhere text-sm text-[var(--ui-text-body)]">{editor.message}</p> : null}
              {editor.publishReceipt ? (
                <p className="m-0 text-sm text-[var(--ui-text-body)]">Publicação de amostra da revisão {editor.publishReceipt.revision} confirmada no simulador.</p>
              ) : null}
              {phase === "conflict" ? (
                <Button
                  aria-disabled={!editor.canReload}
                  className={`${wrapButton} justify-self-start aria-disabled:cursor-not-allowed aria-disabled:opacity-50`}
                  onClick={(event) => { if (editor.canReload) void recover(event.currentTarget, editor.reload); }}
                  variant="outline"
                >
                  Descartar rascunho e carregar revisão do simulador
                </Button>
              ) : null}
              {phase === "uncertain" ? (
                <div className="flex min-w-0 flex-wrap gap-2">
                  <Button className={wrapButton} onClick={(event) => { void recover(event.currentTarget, editor.readback, "Conferindo o resultado…"); }} variant="outline">Conferir resultado no simulador</Button>
                  <Button className={wrapButton} onClick={(event) => { void recover(event.currentTarget, editor.replay, "Repetindo a mesma intenção…"); }} variant="outline">Repetir a mesma intenção</Button>
                </div>
              ) : null}
            </div>
            {previewSelection === key ? (
              <section aria-labelledby={previewId} className="grid min-w-0 gap-2 rounded-lg border border-[var(--ui-border-default)] p-3">
                <h3 className="m-0 text-base font-semibold" id={previewId}>Prévia do rascunho</h3>
                <p className="m-0 wrap-anywhere font-medium">{draft.title || "Documento sem título"}</p>
                <p className="m-0 wrap-anywhere whitespace-pre-wrap text-sm">{draft.body}</p>
              </section>
            ) : null}
            <section aria-label="Histórico de revisões" className="grid min-w-0 gap-2">
              <h3 className="m-0 text-base font-semibold">Revisões do documento</h3>
              <ol className="m-0 grid min-w-0 list-none gap-2 p-0" role="list">
                {document.versions.map((version) => (
                  <li className="flex min-w-0 flex-wrap items-center gap-2 text-sm" key={version.revision}>
                    <span className="min-w-0 wrap-anywhere">Revisão {version.revision} · {version.draft.title}</span>
                    {version.revision === document.revision ? <span className="text-[var(--ui-text-muted)]">Atual</span> : (
                      <Button
                        className={wrapButton}
                        disabled={!editor.canRestore || dirty}
                        onClick={() => { void editor.restore(version.revision); }}
                        variant="outline"
                      >
                        Restaurar revisão {version.revision} como nova versão
                      </Button>
                    )}
                  </li>
                ))}
              </ol>
            </section>
            <details className="min-w-0 rounded-lg border border-[var(--ui-border-default)] p-3">
              <summary className="min-h-11 cursor-pointer content-center rounded-md text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-ring)]">Cenários do simulador</summary>
              <div className="flex min-w-0 flex-wrap gap-2">
                <Button className={wrapButton} disabled={blocking} onClick={() => prepareFault("error")} variant="outline">Simular falha de gravação</Button>
                <Button className={wrapButton} disabled={blocking} onClick={() => prepareFault("timeout-after-commit")} variant="outline">Simular timeout após gravação</Button>
                <Button className={wrapButton} disabled={blocking} onClick={() => { void createConcurrentRevision(); }} variant="outline">Criar revisão concorrente</Button>
              </div>
              <p aria-atomic="true" className="m-0 mt-2 text-sm text-[var(--ui-text-muted)]" role="status">{simulationMessages[key]}</p>
            </details>
          </>
        ) : null}
      </CardBody>
    </Card>
  );
}

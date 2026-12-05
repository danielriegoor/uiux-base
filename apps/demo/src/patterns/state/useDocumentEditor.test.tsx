import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createDocumentAdapter, type DocumentCommand } from "./document-adapter";
import { createDocumentEditorSession, useDocumentEditor } from "./useDocumentEditor";

const a = { accountId: "A", documentId: "shared" };
const b = { accountId: "B", documentId: "shared" };
const seeds = [{ ...a, title: "Documento A", body: "Corpo A" }, { ...b, title: "Documento B", body: "Corpo B" }];

function deferred() {
  let resolve: () => void = () => {};
  const promise = new Promise<void>((done) => { resolve = done; });
  return { promise, resolve };
}

describe("sessão local do editor", () => {
  it("mantém o autosave desligado quando a opção é omitida", async () => {
    vi.useFakeTimers();
    try {
      const adapter = createDocumentAdapter(seeds);
      const apply = vi.spyOn(adapter, "apply");
      const session = createDocumentEditorSession(adapter);
      const hook = renderHook(() => useDocumentEditor({ session, ...a }));
      await act(async () => {});
      expect(hook.result.current.phase).toBe("saved");
      act(() => hook.result.current.edit("title", "Rascunho sem autosave"));
      await act(async () => vi.advanceTimersByTimeAsync(1000));
      expect(apply).not.toHaveBeenCalled();
      expect(hook.result.current).toMatchObject({ phase: "dirty", dirty: true });
    } finally {
      vi.useRealTimers();
    }
  });

  it("serializa autosave e mantém a edição V2 dirty após confirmar V1", async () => {
    const confirmV1 = deferred();
    const confirmV2 = deferred();
    const adapter = createDocumentAdapter(seeds, { afterApply: (command) => command.expectedRevision === 1 ? confirmV1.promise : confirmV2.promise });
    const apply = vi.spyOn(adapter, "apply");
    const session = createDocumentEditorSession(adapter);
    const hook = renderHook(() => useDocumentEditor({ session, ...a, autosaveMs: 15 }));
    await waitFor(() => expect(hook.result.current.phase).toBe("saved"));

    act(() => hook.result.current.edit("title", "V1"));
    await waitFor(() => expect(apply).toHaveBeenCalledTimes(1));
    act(() => hook.result.current.edit("title", "V2"));
    expect(hook.result.current.dirty).toBe(true);
    expect(hook.result.current.draft?.title).toBe("V2");
    expect(apply).toHaveBeenCalledTimes(1);
    await act(async () => confirmV1.resolve());

    await waitFor(() => expect(apply).toHaveBeenCalledTimes(2));
    expect(hook.result.current.document?.revision).toBe(2);
    expect(hook.result.current.dirty).toBe(true);
    expect(apply.mock.calls.map(([command]) => command)).toMatchObject([
      { kind: "save", expectedRevision: 1, draft: { title: "V1" } },
      { kind: "save", expectedRevision: 2, draft: { title: "V2" } }
    ]);
    await act(async () => confirmV2.resolve());
    expect(hook.result.current).toMatchObject({ phase: "saved", dirty: false, document: { revision: 3 }, draft: { title: "V2" } });
  });

  it("isola B e preserva V2 e o histórico de A ao voltar durante a primeira escrita", async () => {
    const holdA = deferred();
    const adapter = createDocumentAdapter(seeds, { beforeApply: (command) => command.accountId === "A" ? holdA.promise : undefined });
    const apply = vi.spyOn(adapter, "apply");
    const session = createDocumentEditorSession(adapter);
    const hook = renderHook((ref) => useDocumentEditor({ session, ...ref, autosaveMs: false }), { initialProps: a });
    await waitFor(() => expect(hook.result.current.phase).toBe("saved"));
    act(() => hook.result.current.edit("title", "A a confirmar"));
    act(() => { void hook.result.current.save(); });
    await waitFor(() => expect(apply).toHaveBeenCalledTimes(1));
    act(() => hook.result.current.edit("title", "A V2 ainda local"));

    hook.rerender(b);
    await waitFor(() => expect(hook.result.current.draft?.title).toBe("Documento B"));
    expect(hook.result.current.canUndo).toBe(false);
    act(() => hook.result.current.edit("title", "B independente"));
    await act(async () => hook.result.current.save());
    expect(hook.result.current.document).toMatchObject({ accountId: "B", revision: 2 });

    hook.rerender(a);
    expect(hook.result.current.draft?.title).toBe("A V2 ainda local");
    expect(hook.result.current.canSave).toBe(false);
    expect(hook.result.current.phase).toBe("saving");
    await act(async () => holdA.resolve());
    await waitFor(() => expect(hook.result.current).toMatchObject({ phase: "dirty", dirty: true, draft: { title: "A V2 ainda local" }, document: { accountId: "A", revision: 2 } }));
    expect(hook.result.current.canUndo).toBe(true);
    expect(apply).toHaveBeenCalledTimes(2);

    await act(async () => hook.result.current.save());
    expect(hook.result.current.document).toMatchObject({ accountId: "A", revision: 3, draft: { title: "A V2 ainda local" } });
  });

  it("preserva o rascunho ao reabrir um recurso cuja revisão mudou fora da sessão", async () => {
    const adapter = createDocumentAdapter(seeds);
    const apply = vi.spyOn(adapter, "apply");
    const session = createDocumentEditorSession(adapter);
    const hook = renderHook((ref) => useDocumentEditor({ session, ...ref, autosaveMs: false }), { initialProps: a });
    await waitFor(() => expect(hook.result.current.phase).toBe("saved"));
    act(() => hook.result.current.edit("title", "Rascunho intacto"));
    hook.rerender(b);
    await waitFor(() => expect(hook.result.current.draft?.title).toBe("Documento B"));
    await adapter.apply({ ...a, expectedRevision: 1, intentId: "externo", kind: "save", draft: { title: "Revisão remota", body: "A" } });
    hook.rerender(a);
    await waitFor(() => expect(hook.result.current).toMatchObject({ phase: "conflict", dirty: true, canSave: false, draft: { title: "Rascunho intacto" } }));
    expect(apply).toHaveBeenCalledTimes(1);
  });

  it.each([{ remoteChanged: false, nextPhase: "dirty" }, { remoteChanged: true, nextPhase: "conflict" }])(
    "retoma leitura com rascunho preservado e resultado $nextPhase", async ({ remoteChanged, nextPhase }) => {
      let cannotReadA = false;
      const adapter = createDocumentAdapter(seeds, { beforeRead: (ref) => {
        if (cannotReadA && ref.accountId === "A") throw new Error("Leitura interrompida");
      } });
      const session = createDocumentEditorSession(adapter);
      const hook = renderHook((ref) => useDocumentEditor({ session, ...ref }), { initialProps: a });
      await waitFor(() => expect(hook.result.current.phase).toBe("saved"));
      act(() => hook.result.current.edit("title", "Rascunho mantido"));
      hook.rerender(b);
      await waitFor(() => expect(hook.result.current.draft?.title).toBe("Documento B"));
      cannotReadA = true;
      hook.rerender(a);
      await waitFor(() => expect(hook.result.current).toMatchObject({ phase: "error", readError: "Leitura interrompida", canSave: false }));

      if (remoteChanged) await adapter.apply({ ...a, expectedRevision: 1, intentId: "externo", kind: "save", draft: { title: "Mudança remota", body: "A" } });
      cannotReadA = false;
      await act(async () => hook.result.current.retryRead());

      expect(hook.result.current).toMatchObject({ phase: nextPhase, dirty: true, canSave: !remoteChanged, draft: { title: "Rascunho mantido" } });
      expect(hook.result.current.readError).toBeUndefined();
    }
  );

  it("ignora leitura tardia de uma montagem anterior mesmo voltando à mesma chave", async () => {
    const late = deferred();
    const base = createDocumentAdapter(seeds);
    let firstA = true;
    let oldSignal: AbortSignal | undefined;
    const adapter = { ...base, async read(ref: typeof a, signal?: AbortSignal) {
      const snapshot = await base.read(ref);
      if (ref.accountId === "A" && firstA) {
        firstA = false;
        oldSignal = signal;
        await late.promise;
      }
      return snapshot;
    } };
    const session = createDocumentEditorSession(adapter);
    const hook = renderHook((ref) => useDocumentEditor({ session, ...ref, autosaveMs: false }), { initialProps: a });
    await waitFor(() => expect(firstA).toBe(false));
    hook.rerender(b);
    await waitFor(() => expect(hook.result.current.draft?.title).toBe("Documento B"));
    await base.apply({ ...a, intentId: "nova", expectedRevision: 1, kind: "save", draft: { title: "A revisado", body: "Novo" } });
    hook.rerender(a);
    await waitFor(() => expect(hook.result.current.draft?.title).toBe("A revisado"));
    await act(async () => late.resolve());
    expect(oldSignal?.aborted).toBe(true);
    expect(hook.result.current.document).toMatchObject({ accountId: "A", revision: 2, draft: { title: "A revisado" } });
  });

  it("expõe o 409 sem apagar o rascunho e só carrega a revisão atual por ação explícita", async () => {
    const adapter = createDocumentAdapter(seeds);
    const session = createDocumentEditorSession(adapter);
    const hook = renderHook(() => useDocumentEditor({ session, ...a, autosaveMs: false }));
    await waitFor(() => expect(hook.result.current.phase).toBe("saved"));
    await adapter.apply({ ...a, expectedRevision: 1, intentId: "externo", kind: "save", draft: { title: "Mudança remota", body: "A" } });
    act(() => hook.result.current.edit("title", "Meu rascunho"));
    await act(async () => hook.result.current.save());
    expect(hook.result.current).toMatchObject({ phase: "conflict", dirty: true, canSave: false, draft: { title: "Meu rascunho" } });
    await act(async () => hook.result.current.save());
    expect((await adapter.read(a)).revision).toBe(2);
    await act(async () => hook.result.current.reload());
    await waitFor(() => expect(hook.result.current).toMatchObject({ phase: "saved", dirty: false, canUndo: false, draft: { title: "Mudança remota" } }));
  });

  it.each([
    { phase: "error", fault: "error", title: "Falha definitiva" },
    { phase: "validation-error", fault: undefined, title: " " },
    { phase: "uncertain", fault: "timeout-after-commit", title: "Confirmação perdida" }
  ] as const)("não repete autosave após $phase", async ({ phase, fault, title }) => {
    vi.useFakeTimers();
    try {
      const adapter = createDocumentAdapter(seeds);
      const apply = vi.spyOn(adapter, "apply");
      const session = createDocumentEditorSession(adapter);
      const hook = renderHook(() => useDocumentEditor({ session, ...a, autosaveMs: 15 }));
      await act(async () => {});
      if (fault) adapter.setNextFault(a, fault);

      act(() => hook.result.current.edit("title", title));
      await act(async () => vi.advanceTimersByTimeAsync(50));
      expect(hook.result.current.phase).toBe(phase);
      await act(async () => vi.advanceTimersByTimeAsync(1000));
      expect(apply).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("não cria outro comando enquanto incerto e repete explicitamente apenas a intenção original", async () => {
    const base = createDocumentAdapter(seeds);
    const apply = vi.fn((command: DocumentCommand) => base.apply(command));
    const session = createDocumentEditorSession({ ...base, apply, readReceipt: async () => null });
    const hook = renderHook(() => useDocumentEditor({ session, ...a, autosaveMs: false }));
    await waitFor(() => expect(hook.result.current.phase).toBe("saved"));
    base.setNextFault(a, "timeout-after-commit");
    act(() => hook.result.current.edit("title", "V1 incerta"));
    await act(async () => hook.result.current.save());
    expect(hook.result.current).toMatchObject({ phase: "uncertain", canSave: false, canPublish: false });
    act(() => hook.result.current.edit("title", "V2 em edição"));
    await act(async () => {
      await hook.result.current.readback();
      await hook.result.current.save();
      await hook.result.current.publish();
    });
    expect(hook.result.current.phase).toBe("uncertain");
    expect(apply).toHaveBeenCalledTimes(1);

    await act(async () => hook.result.current.replay());
    expect(apply.mock.calls[1][0]).toEqual(apply.mock.calls[0][0]);
    expect(hook.result.current).toMatchObject({ phase: "dirty", dirty: true, document: { revision: 2 }, draft: { title: "V2 em edição" } });
    expect((await base.read(a)).versions.map(({ revision }) => revision)).toEqual([1, 2]);
  });

  it.each(["readback", "replay"] as const)("preserva a atividade %s ao trocar de documento e remontar o editor", async (activity) => {
    const hold = deferred();
    const base = createDocumentAdapter(seeds);
    let firstApply = true;
    const apply = vi.fn(async (command: DocumentCommand) => {
      if (!firstApply) await hold.promise;
      firstApply = false;
      return base.apply(command);
    });
    const readReceipt = vi.fn(async (command: DocumentCommand) => {
      await hold.promise;
      return base.readReceipt(command);
    });
    const session = createDocumentEditorSession({ ...base, apply, readReceipt });
    const hook = renderHook((ref) => useDocumentEditor({ session, ...ref }), { initialProps: a });
    await waitFor(() => expect(hook.result.current.phase).toBe("saved"));
    base.setNextFault(a, "timeout-after-commit");
    act(() => hook.result.current.edit("title", "Tentativa A"));
    await act(async () => hook.result.current.save());
    expect(hook.result.current.phase).toBe("uncertain");

    let pending: Promise<void> | undefined;
    act(() => { pending = hook.result.current[activity](); });
    try {
      expect(hook.result.current).toMatchObject({ phase: "saving", pendingActivity: activity, operationKind: "save" });
      hook.rerender(b);
      await waitFor(() => expect(hook.result.current.draft?.title).toBe("Documento B"));
      expect(hook.result.current.pendingActivity).toBeUndefined();
      hook.rerender(a);
      expect(hook.result.current).toMatchObject({ phase: "saving", pendingActivity: activity, operationKind: "save", reading: true });

      hook.unmount();
      const remounted = renderHook(() => useDocumentEditor({ session, ...a }));
      expect(remounted.result.current).toMatchObject({ phase: "saving", pendingActivity: activity, operationKind: "save" });
      expect(remounted.result.current.canSave).toBe(false);

      await act(async () => { hold.resolve(); await pending; });
      expect(remounted.result.current).toMatchObject({ phase: "saved", document: { revision: 2 } });
      expect(remounted.result.current.pendingActivity).toBeUndefined();
      expect(apply).toHaveBeenCalledTimes(activity === "readback" ? 1 : 2);
      const lastRecoveryCommand = activity === "readback" ? readReceipt.mock.calls[0][0] : apply.mock.calls[1][0];
      expect(lastRecoveryCommand).toEqual(apply.mock.calls[0][0]);
    } finally {
      await act(async () => { hold.resolve(); await pending; });
    }
  });

  it("mantém a tentativa incerta após desmontar e confirma pelo recibo sem repetir a escrita", async () => {
    const afterCommit = deferred();
    const adapter = createDocumentAdapter(seeds, { afterApply: () => afterCommit.promise });
    const apply = vi.spyOn(adapter, "apply");
    const session = createDocumentEditorSession(adapter);
    const hook = renderHook(() => useDocumentEditor({ session, ...a, autosaveMs: false }));
    await waitFor(() => expect(hook.result.current.phase).toBe("saved"));
    adapter.setNextFault(a, "timeout-after-commit");
    act(() => hook.result.current.edit("title", "V1 enviada"));
    let save: Promise<void> | undefined;
    act(() => { save = hook.result.current.save(); });
    await waitFor(() => expect(apply).toHaveBeenCalledTimes(1));
    act(() => hook.result.current.edit("title", "V2 local após unmount"));
    hook.unmount();
    afterCommit.resolve();
    await save;

    const remounted = renderHook(() => useDocumentEditor({ session, ...a, autosaveMs: false }));
    expect(remounted.result.current).toMatchObject({ phase: "uncertain", dirty: true, canReload: false, draft: { title: "V2 local após unmount" } });
    await act(async () => remounted.result.current.reload());
    expect(remounted.result.current.phase).toBe("uncertain");

    await act(async () => remounted.result.current.readback());
    expect(remounted.result.current).toMatchObject({ phase: "dirty", dirty: true, document: { revision: 2 }, draft: { title: "V2 local após unmount" } });
    expect(apply).toHaveBeenCalledTimes(1);
  });

  it("restaura uma versão e publica uma revisão conhecida por operações distintas", async () => {
    const adapter = createDocumentAdapter(seeds);
    const apply = vi.spyOn(adapter, "apply");
    const session = createDocumentEditorSession(adapter);
    const hook = renderHook(() => useDocumentEditor({ session, ...a, autosaveMs: false }));
    await waitFor(() => expect(hook.result.current.phase).toBe("saved"));
    act(() => hook.result.current.edit("body", "Editar versão"));
    expect(hook.result.current.canPublish).toBe(false);
    await act(async () => hook.result.current.publish());
    expect(apply).not.toHaveBeenCalled();
    await act(async () => hook.result.current.save());
    await act(async () => hook.result.current.restore(1));
    expect(hook.result.current).toMatchObject({ phase: "saved", dirty: false, document: { revision: 3 }, draft: { body: "Corpo A" } });
    await act(async () => hook.result.current.publish());
    expect(hook.result.current.publishReceipt?.revision).toBe(3);
    expect(apply.mock.calls.map(([command]) => [command.kind, command.expectedRevision])).toEqual([["save", 1], ["restore", 2], ["publish", 3]]);
    expect((await adapter.read(a)).versions).toHaveLength(3);
  });
});

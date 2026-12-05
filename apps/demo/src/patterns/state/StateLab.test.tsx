import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { createDocumentAdapter, type DocumentCommand } from "./document-adapter";
import { createInboxAdapter, type InboxAccount } from "./inbox-adapter";
import { StateLab } from "./StateLab";

const accounts: InboxAccount[] = [
  { id: "a", label: "Conta A", threads: [{ id: "review", title: "Revisão da Conta A", unread: true, messages: [{ id: "note", body: "Histórico exclusivo da Conta A." }] }] },
  { id: "b", label: "Conta B", threads: [{ id: "review", title: "Revisão da Conta B", unread: true, messages: [{ id: "note", body: "Histórico exclusivo da Conta B." }] }] }
];
const resource = { accountId: "a", documentId: "brief" };
const seeds = [
  { ...resource, title: "Documento da Conta A", body: "Texto inicial da Conta A." },
  { ...resource, accountId: "b", title: "Documento da Conta B", body: "Texto inicial da Conta B." }
];

function deferred() {
  let release!: () => void;
  const promise = new Promise<void>((resolve) => { release = resolve; });
  return { promise, release };
}

async function openEditor(documentAdapter: ReturnType<typeof createDocumentAdapter>) {
  const user = userEvent.setup();
  render(<StateLab documentAdapter={documentAdapter} inboxAdapter={createInboxAdapter(accounts)} />);
  await user.click(screen.getByRole("tab", { name: "Editor" }));
  const editor = within(screen.getByRole("tabpanel", { name: "Editor" }));
  const body = await editor.findByRole("textbox", { name: "Conteúdo do documento" });
  return { user, editor, body };
}

describe("laboratório de estado e contratos", () => {
  it("isola conversas com o mesmo identificador quando chega uma leitura atrasada de outra conta", async () => {
    const user = userEvent.setup();
    const readA = deferred();
    const readStarted = vi.fn();
    const source = createInboxAdapter(accounts, {
      beforeRead: (request) => request.accountId === "a" && request.kind === "thread" ? readA.promise : undefined
    });
    const inboxAdapter: typeof source = {
      ...source,
      readThread(ref, signal) {
        if (ref.accountId === "a") readStarted(signal);
        return source.readThread(ref);
      }
    };
    render(<StateLab inboxAdapter={inboxAdapter} />);

    const inbox = within(screen.getByRole("tabpanel", { name: "Caixa de entrada" }));
    const account = screen.getByRole("combobox", { name: "Conta de amostra" });
    await user.click(await inbox.findByRole("button", { name: /Revisão da Conta A/ }));
    await waitFor(() => expect(readStarted).toHaveBeenCalledTimes(1));
    expect(inbox.getByText("Carregando histórico…")).toBeVisible();

    await user.selectOptions(account, within(account).getByRole("option", { name: "Conta B" }));
    expect(readStarted.mock.calls[0][0]?.aborted).toBe(true);
    await user.click(await inbox.findByRole("button", { name: /Revisão da Conta B/ }));
    expect(await inbox.findByText("Histórico exclusivo da Conta B.")).toBeVisible();

    await act(async () => { readA.release(); });
    expect(inbox.queryByText("Histórico exclusivo da Conta A.")).not.toBeInTheDocument();
    expect(inbox.getByText("Histórico exclusivo da Conta B.")).toBeVisible();

    await user.selectOptions(account, within(account).getByRole("option", { name: "Conta A" }));
    expect(await inbox.findByText("Histórico exclusivo da Conta A.")).toBeVisible();
    expect(inbox.queryByText("Histórico exclusivo da Conta B.")).not.toBeInTheDocument();
  });

  it("mantém a conversa visível durante refresh e marca leitura só na conta ativa", async () => {
    const user = userEvent.setup();
    const refresh = deferred();
    let holdRead = false;
    const inboxAdapter = createInboxAdapter(accounts, { beforeRead: () => holdRead ? refresh.promise : undefined });
    render(<StateLab inboxAdapter={inboxAdapter} />);
    const inbox = within(screen.getByRole("tabpanel", { name: "Caixa de entrada" }));
    await user.click(await inbox.findByRole("button", { name: /Revisão da Conta A/ }));
    expect(await inbox.findByText("Histórico exclusivo da Conta A.")).toBeVisible();

    holdRead = true;
    await user.click(inbox.getByRole("button", { name: "Atualizar caixa de entrada" }));
    expect(inbox.getByText("Atualizando esta conta…")).toBeVisible();
    expect(inbox.getByText("Histórico exclusivo da Conta A.")).toBeVisible();
    await act(async () => { refresh.release(); });
    await waitFor(() => expect(inbox.queryByText("Atualizando esta conta…")).not.toBeInTheDocument());

    await user.click(inbox.getByRole("button", { name: "Marcar como lida" }));
    expect(await inbox.findByText("Conversa lida.")).toBeVisible();
    const account = screen.getByRole("combobox", { name: "Conta de amostra" });
    await user.selectOptions(account, within(account).getByRole("option", { name: "Conta B" }));
    await user.click(await inbox.findByRole("button", { name: /Revisão da Conta B/ }));
    expect(await inbox.findByText("Conversa não lida.")).toBeVisible();
  });

  it("mantém o texto editado durante a gravação e grava a nova versão a pedido", async () => {
    const firstSave = deferred();
    const apply = vi.fn((command: DocumentCommand) => {
      if (command.kind === "save") return firstSave.promise;
    });
    const adapter = createDocumentAdapter(seeds, { beforeApply: apply });
    const { user, editor, body } = await openEditor(adapter);
    const save = editor.getByRole("button", { name: "Salvar revisão" });

    await user.type(body, " Primeira edição.");
    await user.click(save);
    expect(editor.getByText(/Salvando revisão/)).toBeVisible();
    expect(apply).toHaveBeenCalledTimes(1);
    await user.type(body, " Segunda edição.");
    await act(async () => { firstSave.release(); });

    expect(await editor.findByText(/Rascunho com alterações por salvar.*Revisão confirmada: 2/)).toBeVisible();
    expect(body).toHaveValue("Texto inicial da Conta A. Primeira edição. Segunda edição.");
    expect(body).toHaveFocus();
    expect((await adapter.read(resource)).draft.body).toBe("Texto inicial da Conta A. Primeira edição.");

    await user.click(save);
    expect(await editor.findByText(/Revisão salva no simulador.*Revisão confirmada: 3/)).toBeVisible();
    expect((await adapter.read(resource)).draft.body).toContain("Segunda edição.");
  });

  it("só agenda autosave depois da ativação explícita", async () => {
    const apply = vi.fn();
    const adapter = createDocumentAdapter(seeds, { beforeApply: apply });
    const { editor, body } = await openEditor(adapter);
    const autosave = editor.getByRole("checkbox", { name: "Salvar automaticamente" });

    vi.useFakeTimers();
    try {
      fireEvent.change(body, { target: { value: "Rascunho que permanece local." } });
      await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
      expect(autosave).not.toBeChecked();
      expect(apply).not.toHaveBeenCalled();

      fireEvent.click(autosave);
      await act(async () => { await vi.advanceTimersByTimeAsync(1500); });
      expect(autosave).toBeChecked();
      expect(apply).toHaveBeenCalledTimes(1);
      expect((await adapter.read(resource)).draft.body).toBe("Rascunho que permanece local.");
    } finally {
      vi.useRealTimers();
    }
  });

  it("preserva o rascunho no conflito até o descarte explícito", async () => {
    const adapter = createDocumentAdapter(seeds);
    const { user, editor, body } = await openEditor(adapter);
    await user.type(body, " Edição local.");
    await adapter.apply({ ...resource, intentId: "parallel-fixture", kind: "save", expectedRevision: 1, draft: { title: "Revisão paralela", body: "Conteúdo da outra revisão." } });
    await user.click(editor.getByRole("button", { name: "Salvar revisão" }));

    expect(await editor.findByText(/Conflito de revisão. Rascunho preservado/)).toBeVisible();
    expect(body).toHaveValue("Texto inicial da Conta A. Edição local.");
    await user.click(editor.getByRole("button", { name: "Descartar rascunho e carregar revisão do simulador" }));
    await waitFor(() => expect(editor.getByRole("textbox", { name: "Conteúdo do documento" })).toHaveValue("Conteúdo da outra revisão."));
    expect(editor.getByRole("textbox", { name: "Título do documento" })).toHaveFocus();
  });

  it("tenta revalidar após falha de leitura sem descartar o rascunho da conta", async () => {
    const retryRead = deferred();
    let failA = false;
    let holdA = false;
    const adapter = createDocumentAdapter(seeds, {
      beforeRead(ref) {
        if (ref.accountId !== "a") return;
        if (failA) {
          failA = false;
          throw new Error("Falha de leitura da Conta A.");
        }
        if (holdA) return retryRead.promise;
      }
    });
    const { user, editor, body } = await openEditor(adapter);
    const account = screen.getByRole("combobox", { name: "Conta de amostra" });
    await user.type(body, " Rascunho preservado.");
    await user.selectOptions(account, within(account).getByRole("option", { name: "Conta B" }));
    await waitFor(() => expect(editor.getByRole("textbox", { name: "Conteúdo do documento" })).toHaveValue("Texto inicial da Conta B."));

    failA = true;
    await user.selectOptions(account, within(account).getByRole("option", { name: "Conta A" }));
    expect(await editor.findByText(/Falha de leitura da Conta A/)).toBeVisible();
    const draft = editor.getByRole("textbox", { name: "Conteúdo do documento" });
    const save = editor.getByRole("button", { name: "Salvar revisão" });
    expect(draft).toHaveValue("Texto inicial da Conta A. Rascunho preservado.");
    expect(save).toHaveAttribute("aria-disabled", "true");

    holdA = true;
    await user.click(editor.getByRole("button", { name: "Tentar ler documento novamente" }));
    expect(editor.getByText(/Atualizando leitura do documento/)).toBeVisible();
    expect(draft).toHaveValue("Texto inicial da Conta A. Rascunho preservado.");
    await act(async () => { retryRead.release(); });
    await waitFor(() => expect(save).toHaveAttribute("aria-disabled", "false"));
    expect(draft).toHaveValue("Texto inicial da Conta A. Rascunho preservado.");
    expect(editor.getByRole("textbox", { name: "Título do documento" })).toHaveFocus();
  });

  it("confere uma gravação incerta antes de uma nova escrita", async () => {
    const apply = vi.fn();
    const adapter = createDocumentAdapter(seeds, { beforeApply: apply });
    const { user, editor, body } = await openEditor(adapter);
    adapter.setNextFault(resource, "timeout-after-commit");
    await user.type(body, " Alteração confirmável.");
    await user.click(editor.getByRole("button", { name: "Salvar revisão" }));

    expect(await editor.findByText(/Resultado incerto/)).toBeVisible();
    expect(editor.getByRole("button", { name: "Salvar revisão" })).toHaveAttribute("aria-disabled", "true");
    expect(apply).toHaveBeenCalledTimes(1);
    await user.click(editor.getByRole("button", { name: "Conferir resultado no simulador" }));
    expect(await editor.findByText(/Revisão salva no simulador.*Revisão confirmada: 2/)).toBeVisible();
    expect(editor.getByRole("textbox", { name: "Título do documento" })).toHaveFocus();
    expect(apply).toHaveBeenCalledTimes(1);
  });

  it.each([
    { mode: "readback", action: "Conferir resultado no simulador", label: "Conferindo o resultado…" },
    { mode: "replay", action: "Repetir a mesma intenção", label: "Repetindo a mesma intenção…" }
  ])("mantém o texto de $mode pendente depois de remontar o editor", async ({ mode, action, label }) => {
    const pending = deferred();
    const base = createDocumentAdapter(seeds);
    let writes = 0;
    const adapter: typeof base = {
      ...base,
      apply: vi.fn(async (command: DocumentCommand) => {
        writes += 1;
        if (mode === "replay" && writes === 2) await pending.promise;
        return base.apply(command);
      }),
      readReceipt: vi.fn(async (command: DocumentCommand) => {
        await pending.promise;
        return base.readReceipt(command);
      })
    };
    const { user, editor, body } = await openEditor(adapter);
    adapter.setNextFault(resource, "timeout-after-commit");
    await user.type(body, " Revisão.");
    await user.click(editor.getByRole("button", { name: "Salvar revisão" }));
    await user.click(await editor.findByRole("button", { name: action }));
    expect(editor.getByText(/Revisão confirmada: 1/)).toHaveTextContent(label);

    await user.click(screen.getByRole("tab", { name: "Caixa de entrada" }));
    expect(screen.queryByRole("textbox", { name: "Conteúdo do documento" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Editor" }));
    const returned = within(screen.getByRole("tabpanel", { name: "Editor" }));
    expect(returned.getByText(/Revisão confirmada: 1/)).toHaveTextContent(label);
    expect(returned.queryByText(/Salvando revisão/)).not.toBeInTheDocument();
    expect(returned.getByRole("textbox", { name: "Conteúdo do documento" })).toHaveValue("Texto inicial da Conta A. Revisão.");

    await act(async () => { pending.release(); });
    expect(await returned.findByText(/Revisão salva no simulador.*Revisão confirmada: 2/)).toBeVisible();
    expect(adapter.apply).toHaveBeenCalledTimes(mode === "replay" ? 2 : 1);
    expect(adapter.readReceipt).toHaveBeenCalledTimes(mode === "readback" ? 1 : 0);
  });

  it("mantém prévia e histórico de edição locais e registra restauração e publicação em ações distintas", async () => {
    const apply = vi.fn();
    const adapter = createDocumentAdapter(seeds, { beforeApply: apply });
    const { user, editor, body } = await openEditor(adapter);

    await user.type(body, " Nova passagem.");
    await user.click(editor.getByRole("button", { name: "Preparar prévia" }));
    const preview = within(editor.getByRole("region", { name: "Prévia do rascunho" }));
    expect(preview.getByText(/Nova passagem/)).toBeVisible();
    expect(apply).not.toHaveBeenCalled();

    await user.click(editor.getByRole("button", { name: "Desfazer edição" }));
    expect(body).toHaveValue("Texto inicial da Conta A.");
    await user.click(editor.getByRole("button", { name: "Refazer edição" }));
    expect(body).toHaveValue("Texto inicial da Conta A. Nova passagem.");
    expect(apply).not.toHaveBeenCalled();

    await user.click(editor.getByRole("button", { name: "Salvar revisão" }));
    const restore = await editor.findByRole("button", { name: "Restaurar revisão 1 como nova versão" });
    await user.click(restore);
    expect(await editor.findByText(/Revisão confirmada: 3/)).toBeVisible();
    expect(body).toHaveValue("Texto inicial da Conta A.");

    await user.click(editor.getByRole("button", { name: "Simular publicação" }));
    expect(await editor.findByText("Publicação de amostra da revisão 3 confirmada no simulador.")).toBeVisible();
    expect(apply.mock.calls.map(([command]) => command.kind)).toEqual(["save", "restore", "publish"]);
    expect((await adapter.read(resource)).versions.map(({ revision }) => revision)).toEqual([1, 2, 3]);
  });
});

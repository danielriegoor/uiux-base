import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { createInboxAdapter, type InboxAccount } from "./inbox-adapter";
import { inboxKeys, useScopedInbox } from "./useScopedInbox";

const accounts: InboxAccount[] = [
  { id: "A", label: "Conta A", threads: [{ id: "shared", title: "Conversa A", unread: true, messages: [{ id: "same", body: "Somente A" }] }] },
  { id: "B", label: "Conta B", threads: [{ id: "shared", title: "Conversa B", unread: true, messages: [{ id: "same", body: "Somente B" }] }] }
];

function queryHarness() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }
  return { client, wrapper: Wrapper };
}

describe("Inbox com cache por conta", () => {
  it("aborta a leitura anterior e mantém B quando A termina mesmo ignorando o sinal", async () => {
    let releaseA: () => void = () => {};
    const holdA = new Promise<void>((resolve) => { releaseA = resolve; });
    let signalA: AbortSignal | undefined;
    let readsA = 0;
    const base = createInboxAdapter(accounts);
    const adapter = { ...base, readThread: async (ref: { accountId: string; threadId: string }, signal?: AbortSignal) => {
      if (ref.accountId === "A" && ++readsA === 1) {
        signalA = signal;
        await holdA;
        const previous = await base.readThread(ref);
        return { ...previous, messages: [{ id: "same", body: "A da leitura antiga" }] };
      }
      return base.readThread(ref);
    } };
    const { client, wrapper } = queryHarness();
    const hook = renderHook(({ accountId }) => useScopedInbox({ adapter, accountId, threadId: "shared" }), {
      wrapper, initialProps: { accountId: "A" }
    });

    hook.rerender({ accountId: "B" });
    await waitFor(() => expect(hook.result.current.thread.data?.messages[0].body).toBe("Somente B"));
    expect(signalA?.aborted).toBe(true);
    expect(client.getQueryData(inboxKeys.thread("A", "shared"))).toBeUndefined();

    hook.rerender({ accountId: "A" });
    await waitFor(() => expect(hook.result.current.thread.data?.messages[0].body).toBe("Somente A"));
    await act(async () => releaseA());

    expect(hook.result.current.thread.data?.messages[0].body).toBe("Somente A");
    expect(readsA).toBe(2);
    expect(client.getQueryData(inboxKeys.thread("B", "shared"))).toMatchObject({ title: "Conversa B" });
  });

  it("invalida somente a conta e a conversa da operação, mesmo após trocar a seleção", async () => {
    let releaseA: () => void = () => {};
    const holdA = new Promise<void>((resolve) => { releaseA = resolve; });
    const adapter = createInboxAdapter(accounts, { beforeMarkRead: () => holdA });
    const { client, wrapper } = queryHarness();
    const invalidate = vi.spyOn(client, "invalidateQueries");
    const hook = renderHook(({ accountId }) => useScopedInbox({ adapter, accountId, threadId: "shared" }), {
      wrapper, initialProps: { accountId: "A" }
    });
    await waitFor(() => expect(hook.result.current.thread.data?.title).toBe("Conversa A"));
    let pending: ReturnType<typeof hook.result.current.markRead>;
    act(() => { pending = hook.result.current.markRead(); });
    hook.rerender({ accountId: "B" });
    expect(hook.result.current.markingRead).toBe(false);
    await act(async () => { releaseA(); await pending; });

    expect(invalidate.mock.calls.map(([filter]) => filter)).toEqual([
      { queryKey: inboxKeys.thread("A", "shared"), exact: true },
      { queryKey: inboxKeys.threads("A"), exact: true }
    ]);
    await waitFor(() => expect(hook.result.current.thread.data).toMatchObject({ title: "Conversa B", unread: true }));
  });

  it("mantém o bloqueio da conta A quando A e B têm operações pendentes simultâneas", async () => {
    let releaseA: () => void = () => {};
    let releaseB: () => void = () => {};
    const holdA = new Promise<void>((resolve) => { releaseA = resolve; });
    const holdB = new Promise<void>((resolve) => { releaseB = resolve; });
    const adapter = createInboxAdapter(accounts, { beforeMarkRead: (ref) => ref.accountId === "A" ? holdA : holdB });
    const mark = vi.spyOn(adapter, "markRead");
    const { wrapper } = queryHarness();
    const hook = renderHook(({ accountId }) => useScopedInbox({ adapter, accountId, threadId: "shared" }), {
      wrapper, initialProps: { accountId: "A" }
    });
    let pendingA: ReturnType<typeof hook.result.current.markRead>;
    let pendingB: ReturnType<typeof hook.result.current.markRead>;
    act(() => { pendingA = hook.result.current.markRead(); });
    hook.rerender({ accountId: "B" });
    act(() => { pendingB = hook.result.current.markRead(); });
    await waitFor(() => expect(mark).toHaveBeenCalledTimes(2));

    hook.rerender({ accountId: "A" });
    let duplicate: ReturnType<typeof hook.result.current.markRead> = undefined;
    act(() => { duplicate = hook.result.current.markRead(); });
    try {
      expect(hook.result.current.markingRead).toBe(true);
      expect(duplicate).toBeUndefined();
    } finally {
      await act(async () => { releaseA(); releaseB(); await Promise.all([pendingA, pendingB, duplicate]); });
    }
    expect(mark).toHaveBeenCalledTimes(2);
  });
});

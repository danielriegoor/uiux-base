export type InboxMessage = { id: string; body: string };
export type InboxThread = { id: string; title: string; unread: boolean; messages: InboxMessage[] };
export type InboxAccount = { id: string; label: string; threads: readonly InboxThread[] };
export type InboxThreadRef = { accountId: string; threadId: string };
export type InboxReadRequest = { kind: "threads"; accountId: string } | ({ kind: "thread" } & InboxThreadRef);

export type InboxAdapter = {
  listThreads: (accountId: string, signal?: AbortSignal) => Promise<InboxThread[]>;
  readThread: (ref: InboxThreadRef, signal?: AbortSignal) => Promise<InboxThread>;
  markRead: (ref: InboxThreadRef) => Promise<void>;
};

type DemoInboxOptions = {
  beforeRead?: (request: InboxReadRequest, signal?: AbortSignal) => void | Promise<void>;
  beforeMarkRead?: (ref: InboxThreadRef) => void | Promise<void>;
};

export function createInboxAdapter(accounts: readonly InboxAccount[], options: DemoInboxOptions = {}): InboxAdapter {
  const threads = new Map(accounts.map((account) => [account.id, new Map(account.threads.map((thread) => [thread.id, structuredClone(thread)]))]));

  async function beforeRead(request: InboxReadRequest, signal?: AbortSignal) {
    signal?.throwIfAborted();
    await options.beforeRead?.(request, signal);
    signal?.throwIfAborted();
  }

  function findThread({ accountId, threadId }: InboxThreadRef) {
    const thread = threads.get(accountId)?.get(threadId);
    if (!thread) throw new Error("Conversa indisponível nesta conta.");
    return thread;
  }

  return {
    async listThreads(accountId, signal) {
      await beforeRead({ kind: "threads", accountId }, signal);
      const account = threads.get(accountId);
      if (!account) throw new Error("Conta indisponível.");
      return structuredClone([...account.values()]);
    },
    async readThread(ref, signal) {
      await beforeRead({ kind: "thread", ...ref }, signal);
      return structuredClone(findThread(ref));
    },
    async markRead(ref) {
      await options.beforeMarkRead?.(ref);
      findThread(ref).unread = false;
    }
  };
}

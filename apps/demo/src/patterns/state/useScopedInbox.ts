import { skipToken, useMutation, useMutationState, useQuery, useQueryClient } from "@tanstack/react-query";
import type { InboxAdapter, InboxThreadRef } from "./inbox-adapter";

export const inboxKeys = {
  threads: (accountId: string) => ["demo-inbox", accountId, "threads"] as const,
  thread: (accountId: string, threadId: string | undefined) => ["demo-inbox", accountId, "thread", threadId ?? null] as const,
  markRead: (accountId: string, threadId: string | undefined) => ["demo-inbox", accountId, "mark-read", threadId ?? null] as const
};

export function useScopedInbox({ adapter, accountId, threadId }: { adapter: InboxAdapter; accountId: string; threadId?: string }) {
  const client = useQueryClient();
  const threads = useQuery({
    queryKey: inboxKeys.threads(accountId),
    queryFn: ({ queryKey: [, scope], signal }) => adapter.listThreads(scope, signal),
    placeholderData: undefined
  });
  const thread = useQuery({
    queryKey: inboxKeys.thread(accountId, threadId),
    queryFn: threadId === undefined ? skipToken : ({ signal }) => adapter.readThread({ accountId, threadId }, signal),
    placeholderData: undefined
  });
  const mutationKey = inboxKeys.markRead(accountId, threadId);
  const mutation = useMutation({
    mutationKey,
    mutationFn: (ref: InboxThreadRef) => adapter.markRead(ref),
    retry: false,
    onSuccess: async (_, ref) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: inboxKeys.thread(ref.accountId, ref.threadId), exact: true }),
        client.invalidateQueries({ queryKey: inboxKeys.threads(ref.accountId), exact: true })
      ]);
    }
  });
  const scope = { mutationKey, exact: true };
  const operations = useMutationState({ filters: scope, select: ({ state }) => ({ status: state.status, error: state.error }) });
  const markReadError = operations.at(-1)?.error;
  return {
    threads, thread,
    refresh: () => Promise.all([threads.refetch(), threadId === undefined ? undefined : thread.refetch()]),
    markRead: () => threadId === undefined || client.isMutating(scope) > 0 ? undefined : mutation.mutateAsync({ accountId, threadId }).catch(() => {}),
    markingRead: operations.some(({ status }) => status === "pending"),
    markReadError: markReadError instanceof Error ? markReadError : null
  };
}

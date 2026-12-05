import { useId } from "react";
import { Button, Card, CardBody, CardDescription, CardHeader, CardTitle, EmptyState, ErrorState, LoadingState } from "uiux-base";
import type { createInboxAdapter } from "./inbox-adapter";
import { useScopedInbox } from "./useScopedInbox";

type ScopedInboxRecipeProps = {
  accountId: string;
  adapter: ReturnType<typeof createInboxAdapter>;
  onSelectThread: (id: string) => void;
  threadId?: string;
};

const wrapButton = "h-auto min-h-11 max-w-full whitespace-normal py-2";

export function ScopedInboxRecipe({ accountId, adapter, onSelectThread, threadId }: ScopedInboxRecipeProps) {
  const headingId = useId();
  const threadHeadingId = useId();
  const { threads, thread, refresh, markRead, markingRead, markReadError } = useScopedInbox({ adapter, accountId, threadId });
  const loading = !threads.data && threads.isPending;
  const refreshing = threads.isRefetching || thread.isRefetching;

  return (
    <Card aria-labelledby={headingId} as="section" className="min-w-0">
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <CardTitle id={headingId}>Conversas por conta</CardTitle>
          <CardDescription>Abra uma conversa para ler o histórico e marcar a leitura.</CardDescription>
        </div>
        {threads.data ? (
          <Button
            aria-disabled={refreshing}
            className={`${wrapButton} aria-disabled:cursor-not-allowed aria-disabled:opacity-50`}
            onClick={() => { if (!refreshing) void refresh(); }}
            variant="outline"
          >
            Atualizar caixa de entrada
          </Button>
        ) : null}
      </CardHeader>
      <CardBody className="grid min-w-0 gap-3">
        {refreshing ? <p className="m-0 text-sm text-[var(--ui-text-muted)]" role="status">Atualizando esta conta…</p> : null}
        {loading ? <LoadingState title="Carregando conversas…" /> : null}
        {threads.isError ? (
          <ErrorState
            action={<Button className={wrapButton} onClick={() => { void refresh(); }} variant="outline">Tentar carregar conversas</Button>}
            title="Falha ao carregar conversas."
          />
        ) : null}
        {threads.data?.length === 0 ? <EmptyState title="Nenhuma conversa nesta conta." /> : null}
        {threads.data?.length ? (
          <div className="grid min-w-0 items-start gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <nav aria-label="Conversas da conta selecionada" className="grid min-w-0 gap-2">
              {threads.data.map((item) => (
                <Button
                  aria-pressed={item.id === threadId}
                  className={`${wrapButton} min-w-0 justify-start gap-2 wrap-anywhere text-start`}
                  key={item.id}
                  onClick={() => onSelectThread(item.id)}
                  variant={item.id === threadId ? "secondary" : "outline"}
                >
                  <span>{item.title}</span>
                  {item.unread ? <span className="text-xs font-normal">Não lida</span> : null}
                </Button>
              ))}
            </nav>
            <section aria-labelledby={threadHeadingId} className="grid min-w-0 gap-3 rounded-lg border border-[var(--ui-border-default)] p-3">
              <h3 className="m-0 wrap-anywhere text-base font-semibold" id={threadHeadingId}>{thread.data?.title ?? "Histórico da conversa"}</h3>
              {threadId ? null : <p className="m-0 text-sm text-[var(--ui-text-muted)]">Selecione uma conversa para ler as mensagens.</p>}
              {threadId && thread.isPending ? <LoadingState title="Carregando histórico…" /> : null}
              {thread.isError ? (
                <ErrorState
                  action={<Button className={wrapButton} onClick={() => { void thread.refetch(); }} variant="outline">Tentar carregar histórico</Button>}
                  title="Falha ao carregar o histórico."
                />
              ) : null}
              {thread.data ? (
                <>
                  {thread.data.messages.length ? (
                    <ol aria-label="Mensagens da conversa" className="m-0 grid list-none gap-2 p-0" role="list">
                      {thread.data.messages.map((message) => (
                        <li className="wrap-anywhere rounded-md bg-[var(--ui-surface-muted)] p-2 text-sm" key={message.id}>{message.body}</li>
                      ))}
                    </ol>
                  ) : <EmptyState title="Nenhuma mensagem nesta conversa." />}
                  <Button
                    aria-disabled={!thread.data.unread || markingRead}
                    className={`${wrapButton} justify-self-start aria-disabled:cursor-not-allowed aria-disabled:opacity-50`}
                    onClick={() => { if (thread.data?.unread && !markingRead) void markRead(); }}
                    variant="outline"
                  >
                    Marcar como lida
                  </Button>
                  <p aria-atomic="true" className="m-0 text-sm text-[var(--ui-text-muted)]" role="status">
                    {markingRead ? "Marcando esta conversa como lida…" : thread.data.unread ? "Conversa não lida." : "Conversa lida."}
                  </p>
                  {markReadError ? <p className="m-0 text-sm text-[var(--ui-danger-solid)]" role="alert">Falha ao marcar a conversa como lida.</p> : null}
                </>
              ) : null}
            </section>
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}

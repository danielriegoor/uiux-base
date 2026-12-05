import { useEffect, useId, useRef, useState } from "react";
import { Button, Card, CardDescription, CardHeader, CardTitle, EmptyState, ErrorState, Field, LoadingState, Textarea } from "uiux-base";

const threads = [
  { id: "review", title: "Sessão de revisão", message: "A lista de referências está pronta para leitura." },
  { id: "samples", title: "Caderno de amostras", message: "O material de amostra está reunido nesta conversa." }
] as const;

type ThreadId = typeof threads[number]["id"];
type InboxScenario = "ready" | "loading" | "empty" | "error";

export function InboxRecipe({ selectClassName }: { selectClassName: string }) {
  const headingId = useId();
  const threadId = useId();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [scenario, setScenario] = useState<InboxScenario>("ready");
  const [selectedId, setSelectedId] = useState<ThreadId>("review");
  const [drafts, setDrafts] = useState<Partial<Record<ThreadId, string>>>({});
  const [replies, setReplies] = useState<Partial<Record<ThreadId, string[]>>>({});
  const [pendingId, setPendingId] = useState<ThreadId | null>(null);
  const [completedId, setCompletedId] = useState<ThreadId | null>(null);
  const selected = threads.find((item) => item.id === selectedId)!;
  const draft = drafts[selectedId] ?? "";

  useEffect(() => () => {
    if (timer.current !== null) clearTimeout(timer.current);
  }, []);

  function simulateReply() {
    const text = draft.trim();
    if (!text || timer.current !== null) return;
    const target = selectedId;
    setPendingId(target);
    setCompletedId(null);

    timer.current = setTimeout(() => {
      timer.current = null;
      setReplies((previous) => ({ ...previous, [target]: [...(previous[target] ?? []), text] }));
      setDrafts((previous) => ({ ...previous, [target]: "" }));
      setPendingId(null);
      setCompletedId(target);
    }, 650);
  }

  return (
    <Card aria-labelledby={headingId} as="section">
      <CardHeader>
        <CardTitle id={headingId}>Caixa de entrada de amostra</CardTitle>
        <CardDescription>Conversa fictícia para experimentar estados de lista, histórico e resposta local.</CardDescription>
      </CardHeader>
      <Field
        className="max-w-xs"
        label="Estado da caixa de entrada"
        renderControl={(getControlProps) => (
          <select
            {...getControlProps()}
            className={selectClassName}
            onChange={(event) => setScenario(event.currentTarget.value as InboxScenario)}
            value={scenario}
          >
            <option value="ready">Disponível</option>
            <option value="loading">Carregando</option>
            <option value="empty">Sem conversas</option>
            <option value="error">Falha</option>
          </select>
        )}
      />
      {scenario === "loading" ? <LoadingState title="Carregando conversas de amostra" /> : null}
      {scenario === "empty" ? <EmptyState title="Nenhuma conversa de amostra" /> : null}
      {scenario === "error" ? (
        <ErrorState
          action={<Button className="h-auto min-h-11 whitespace-normal py-2" onClick={() => setScenario("ready")} variant="outline">Voltar ao estado disponível</Button>}
          title="Falha simulada ao listar conversas."
        />
      ) : null}
      {scenario === "ready" ? (
        <div className="grid min-w-0 gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <nav aria-label="Conversas de amostra" className="grid content-start gap-2">
            {threads.map((thread) => (
              <Button
                aria-pressed={thread.id === selectedId}
                className="h-auto min-h-11 min-w-0 justify-start whitespace-normal py-2 text-start"
                key={thread.id}
                onClick={() => setSelectedId(thread.id)}
                variant={thread.id === selectedId ? "secondary" : "outline"}
              >
                {thread.title}
              </Button>
            ))}
          </nav>
          <section aria-labelledby={threadId} className="grid min-w-0 gap-3 rounded-lg border border-[var(--ui-border-default)] p-3">
            <h3 className="m-0 text-base font-semibold" id={threadId}>{selected.title}</h3>
            <ol aria-label="Histórico da conversa de amostra" className="m-0 grid list-none gap-2 p-0" role="list">
              <li className="wrap-anywhere rounded-md bg-[var(--ui-surface-muted)] p-2 text-sm">{selected.message}</li>
              {replies[selectedId]?.map((text, index) => (
                <li className="wrap-anywhere rounded-md bg-[var(--ui-accent-surface)] p-2 text-sm text-[var(--ui-accent-text)]" key={index}>
                  <strong>Resposta local</strong>
                  <p className="m-0">{text}</p>
                </li>
              ))}
            </ol>
            <form
              aria-label="Responder à conversa de amostra"
              className="grid min-w-0 gap-2"
              onSubmit={(event) => { event.preventDefault(); simulateReply(); }}
            >
              <Field
                disabled={pendingId === selectedId}
                label="Resposta de amostra"
                renderControl={(getControlProps) => (
                  <Textarea
                    {...getControlProps()}
                    onChange={(event) => {
                      const text = event.currentTarget.value;
                      setDrafts((previous) => ({ ...previous, [selectedId]: text }));
                    }}
                    value={draft}
                  />
                )}
              />
              <Button className="h-auto min-h-11 justify-self-start whitespace-normal py-2" disabled={pendingId !== null || !draft.trim()} type="submit">
                Simular resposta
              </Button>
            </form>
            <p aria-atomic="true" className="m-0 text-sm text-[var(--ui-text-muted)]" role="status">
              {pendingId === selectedId ? "Preparando resposta de amostra…" : completedId === selectedId ? "Resposta simulada nesta conversa." : ""}
            </p>
          </section>
        </div>
      ) : null}
    </Card>
  );
}

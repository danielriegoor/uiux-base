import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { Field, Tabs, TabsContent, TabsList, TabsTrigger } from "uiux-base";
import { createDocumentAdapter } from "./document-adapter";
import { EditorRecipe } from "./EditorRecipe";
import { createInboxAdapter, type InboxAccount } from "./inbox-adapter";
import { ScopedInboxRecipe } from "./ScopedInboxRecipe";
import { createDocumentEditorSession } from "./useDocumentEditor";

const accounts: InboxAccount[] = [
  {
    id: "a", label: "Conta A", threads: [
      {
        id: "review", title: "Revisão da Conta A", unread: true,
        messages: [{ id: "welcome", body: "O planejamento da Conta A está pronto para revisão." }]
      },
      {
        id: "archive", title: "Arquivo da Conta A", unread: false,
        messages: [{ id: "welcome", body: "As referências da Conta A foram organizadas." }]
      }
    ]
  },
  {
    id: "b", label: "Conta B", threads: [
      {
        id: "review", title: "Revisão da Conta B", unread: true,
        messages: [{ id: "welcome", body: "A lista de materiais da Conta B está pronta para revisão." }]
      },
      {
        id: "archive", title: "Arquivo da Conta B", unread: false,
        messages: [{ id: "welcome", body: "O acervo da Conta B foi conferido." }]
      }
    ]
  }
];

const documents = accounts.flatMap(({ id, label }) => [
  { accountId: id, documentId: "brief", title: `Planejamento da ${label}`, body: `Organizar a próxima revisão de materiais da ${label}.` },
  { accountId: id, documentId: "notes", title: `Anotações da ${label}`, body: `Registrar os próximos passos da ${label}.` }
]);

type StateLabProps = {
  inboxAdapter?: ReturnType<typeof createInboxAdapter>;
  documentAdapter?: ReturnType<typeof createDocumentAdapter>;
  autosaveMs?: number;
};

function pauseLocalSimulation(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

export function StateLab({ inboxAdapter, documentAdapter, autosaveMs }: StateLabProps = {}) {
  const [accountId, setAccountId] = useState("a");
  const [documentId, setDocumentId] = useState("brief");
  const [selectedThreads, setSelectedThreads] = useState<Record<string, string>>({});
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } }));
  const [inbox] = useState(() => inboxAdapter ?? createInboxAdapter(accounts, { beforeRead: () => pauseLocalSimulation(200) }));
  const [editor] = useState(() => {
    const adapter = documentAdapter ?? createDocumentAdapter(documents, { beforeApply: () => pauseLocalSimulation(550) });
    return { adapter, session: createDocumentEditorSession(adapter) };
  });

  return (
    <QueryClientProvider client={client}>
      <div className="grid min-w-0 gap-4">
        <Field
          className="max-w-xs"
          description="Lista, histórico e documento acompanham a conta selecionada. Os registros são fictícios e vivem em memória."
          label="Conta de amostra"
          renderControl={(getControlProps) => (
            <select
              {...getControlProps()}
              className="h-11 w-full rounded-[var(--ui-radius-control,var(--radius-md,0.375rem))] border border-[color:var(--ui-border-control,var(--ui-border-strong))] bg-[var(--ui-surface-panel)] px-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-ring)]"
              onChange={(event) => setAccountId(event.currentTarget.value)}
              value={accountId}
            >
              {accounts.map((account) => <option key={account.id} value={account.id}>{account.label}</option>)}
            </select>
          )}
        />
        <Tabs className="min-w-0" defaultValue="inbox">
          <TabsList aria-label="Receitas de estado" className="h-auto max-w-full flex-wrap">
            <TabsTrigger className="min-h-11" value="inbox">Caixa de entrada</TabsTrigger>
            <TabsTrigger className="min-h-11" value="editor">Editor</TabsTrigger>
          </TabsList>
          <TabsContent className="min-w-0" value="inbox">
            <ScopedInboxRecipe
              accountId={accountId}
              adapter={inbox}
              onSelectThread={(threadId) => setSelectedThreads((current) => ({ ...current, [accountId]: threadId }))}
              threadId={selectedThreads[accountId]}
            />
          </TabsContent>
          <TabsContent className="min-w-0" value="editor">
            <EditorRecipe
              accountId={accountId}
              adapter={editor.adapter}
              autosaveMs={autosaveMs}
              documentId={documentId}
              onSelectDocument={setDocumentId}
              session={editor.session}
            />
          </TabsContent>
        </Tabs>
      </div>
    </QueryClientProvider>
  );
}

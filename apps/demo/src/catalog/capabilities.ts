export type CapabilityStatus = "available" | "recipe" | "experimental";

export type Capability = {
  id: string;
  title: string;
  status: CapabilityStatus;
  module: string;
  exports: readonly string[];
  summary: string;
  when: string;
  avoid: string;
  contracts: string;
  accessibility: string;
  loading: string;
  dependencies: readonly string[];
  css: readonly string[];
  exampleHref: string;
  exampleLabel?: string;
  docsHref: string;
};

const docs = (path: string) => `https://github.com/danielriegoor/uiux-base/blob/main/docs/${path}`;
const baseCss = ["uiux-base/styles.css"];
const coreLoading = "ESM com tree shaking; nenhuma entrada Kanban/mídia ou adapter de formulário/cache é exigido pelo root.";
const coreDeps = ["React e React DOM 18 ou 19", "uiux-base-app-kit (dependência interna)"];

function core(input: Omit<Capability, "status" | "module" | "css" | "dependencies" | "loading"> & Partial<Pick<Capability, "css" | "dependencies" | "loading">>): Capability {
  return { status: "available", module: "uiux-base", css: baseCss, dependencies: coreDeps, loading: coreLoading, ...input };
}

export const capabilities: readonly Capability[] = [
  core({
    id: "surfaces", title: "Cards e enquadramento", exports: ["Card", "CardBody", "CardButton", "CardDescription", "CardFooter", "CardHeader", "CardLink", "CardMedia", "CardTitle", "MediaFrame"],
    summary: "Superfícies compostas, ações sem interação aninhada e imagem com proporção reservada.",
    when: "Conteúdo informativo, card acionável ou mídia com contain/cover e dimensões conhecidas.",
    avoid: "Altura fixa global ou clique de card envolvendo outro botão/link.",
    contracts: "children, variantes semânticas, dimensions/ratio/fit/position e renderImage fornecidos pelo consumidor.",
    accessibility: "Link/botão real, alt explícito, foco fora do recorte da mídia e texto que pode crescer.",
    exampleHref: "/components/themes", docsHref: docs("theme-and-surfaces.md")
  }),
  core({
    id: "composition", title: "Composição de páginas", exports: ["Container", "Section", "SectionHeading", "CardGrid", "FAQ", "Stepper"],
    summary: "Largura, seções, hierarquia de títulos, grades, perguntas e progresso sem estética de nicho.",
    when: "Reutilizar estrutura entre uma página operacional, comercial, editorial ou tecnológica.",
    avoid: "Transformar Stepper em orquestrador de formulário ou forçar todos os cards à mesma altura.",
    contracts: "Props HTML, headingLevel/headingId, columns, FAQ items e currentStepId controlado.",
    accessibility: "Seção nomeada explicitamente, headings reais, details/summary nativos, ol e aria-current=step.",
    exampleHref: "/recipes/commercial", docsHref: docs("catalog-and-recipes.md")
  }),
  core({
    id: "theme", title: "Tokens, tema e utilitários", exports: ["ThemeScope", "ThemeToggle", "UiFoundationMark", "cn", "colorTokens", "componentTokens", "spacingTokens", "themeTokens"],
    summary: "Papéis visuais, preset legacy/modern e identidade isolada por árvore/host de portal.",
    when: "Trocar paleta, raio, densidade e tema sem reescrever o comportamento da página.",
    avoid: "Copiar identidade de produto para defaults ou importar agregado e CSS separado em duplicidade.",
    contracts: "ThemeScope recebe theme/preset/density/style; tema controlado e tokens são escolhas do consumidor.",
    accessibility: "Contraste medido em cada marca, estado com texto e reduced motion preservando ações.",
    css: [...baseCss, "uiux-base/tokens.css", "uiux-base/reset.css", "uiux-base/components.css"],
    exampleHref: "/components/themes", docsHref: docs("theme-and-surfaces.md")
  }),
  core({
    id: "fields", title: "Campos e estrutura de formulário", exports: ["Checkbox", "Field", "FieldDescription", "FieldError", "FieldGroup", "FieldLabel", "FormSection", "Input", "PasswordInput", "SubmitBar", "Textarea"],
    summary: "Controles nativos, senha visível sob ação e ligações entre label, ajuda e erro.",
    when: "Compor entradas acessíveis com estado/validação pertencentes ao produto.",
    avoid: "Persistência automática, política de senha universal ou DTO de backend dentro do componente.",
    contracts: "Refs/props HTML, renderControl(getControlProps), mensagens do consumidor e onCancel explícito.",
    accessibility: "Label persistente, descrições mescladas, aria-invalid e botão de senha sem submit.",
    exampleHref: "/patterns/forms", docsHref: docs("forms-and-overlays.md")
  }),
  core({
    id: "actions", title: "Ações, abas e ajuda", exports: ["Button", "buttonVariants", "Tabs", "TabsContent", "TabsList", "TabsTrigger", "Tooltip", "TooltipContent", "TooltipProvider", "TooltipTrigger"],
    summary: "Ações tipadas, abas de conteúdo e ajuda contextual com primitives existentes.",
    when: "A tarefa pede ação, escolha de painel ou informação adicional acessível.",
    avoid: "Navegação disfarçada de botão, tooltip como único rótulo ou controle dependente só de hover.",
    contracts: "Props/eventos nativos e contratos Radix; Button type=button por padrão.",
    accessibility: "Foco visível, teclado de abas, nome acessível e alvos dimensionados pelos tokens.",
    dependencies: [...coreDeps, "Radix Tabs/Tooltip/Slot", "CVA, clsx, tailwind-merge"],
    exampleHref: "/components", docsHref: docs("forms-and-overlays.md")
  }),
  core({
    id: "overlays", title: "Diálogos, menus e seleção", exports: [
      "Dialog", "DialogClose", "DialogContent", "DialogDescription", "DialogFooter", "DialogHeader", "DialogOverlay", "DialogPortal", "DialogTitle", "DialogTrigger",
      "DropdownMenu", "DropdownMenuCheckboxItem", "DropdownMenuContent", "DropdownMenuGroup", "DropdownMenuItem", "DropdownMenuLabel", "DropdownMenuPortal", "DropdownMenuRadioGroup", "DropdownMenuRadioItem", "DropdownMenuSeparator", "DropdownMenuShortcut", "DropdownMenuSub", "DropdownMenuSubContent", "DropdownMenuSubTrigger", "DropdownMenuTrigger",
      "Select", "SelectContent", "SelectGroup", "SelectItem", "SelectLabel", "SelectScrollDownButton", "SelectScrollUpButton", "SelectSeparator", "SelectTrigger", "SelectValue"
    ],
    summary: "Portais e camadas compostas com foco, tema e controle de abertura.",
    when: "Uma escolha ou tarefa complementar precisa de camada própria sem perder contexto.",
    avoid: "Portais globais que vazam tema ou wrappers que quebram o foco dos primitives.",
    contracts: "Root/Trigger/Content e eventos Radix; portalContainer/getFallbackFocus no Content, container no Portal Radix, todos opt-in.",
    accessibility: "Título/descrição, Escape da camada ativa e retorno lógico; limite herdado durante montagem está documentado.",
    dependencies: [...coreDeps, "Radix Dialog/DropdownMenu/Select"],
    exampleHref: "/patterns/forms", docsHref: docs("forms-and-overlays.md")
  }),
  core({
    id: "collections", title: "Coleções e operação", exports: ["CollectionToolbar", "PageHeader", "DataTable", "DataTableEmptyState", "DataTablePagination", "DataTableToolbar", "KpiCard", "StatusBadge"],
    summary: "Cabeçalho, filtros/views e tabela client ou manual sem reaplicar paginação remota.",
    when: "Exibir coleção, contagem, métricas e ações com identidade estável por linha.",
    avoid: "Filtrar/paginar duas vezes ou decidir estado selecionando texto do DOM.",
    contracts: "Modo manual recebe estado+onStateChange, getRowId e totalRows/hasNext; URL e backend são adapters do consumidor.",
    accessibility: "Busca nomeada, região de scroll local, ações focáveis e significado textual nos estados.",
    dependencies: [...coreDeps, "TanStack React Table"],
    exampleHref: "/patterns/collections", docsHref: docs("collections-and-navigation.md")
  }),
  core({
    id: "feedback", title: "Estados e notificações", exports: ["BlockedState", "EmptyState", "ErrorState", "LoadingState", "Skeleton", "ToastProvider", "toast"],
    summary: "Loading, vazio, erro, bloqueio e notificações sem regra de negócio.",
    when: "Explicar o estado atual e oferecer a ação apropriada de recuperação.",
    avoid: "Usar guard visual como autorização ou afirmar sucesso persistido apenas por uma notificação.",
    contracts: "Conteúdo/ação do consumidor; ToastProvider e toast para feedback transitório.",
    accessibility: "Status/alert quando aplicável, texto persistente para informação essencial e foco preservado.",
    dependencies: [...coreDeps, "Sonner"],
    exampleHref: "/components/feedback", docsHref: docs("template-usage.md")
  }),
  {
    id: "app-kit", title: "Shell, navegação e estado visual", status: "available", module: "uiux-base-app-kit",
    exports: ["AppStateBoundary", "DashboardContent", "DashboardShell", "GuardNotice", "PortalHostProvider", "RequireAccess", "Sidebar", "StatusBar", "Topbar", "WorkspaceStateNotice", "createAppMetadata", "createRouteNav", "useAsyncState", "useDisclosure", "usePortalHost"],
    summary: "Estrutura de app, navegação controlada e helpers genéricos, também reexportados pelo root.",
    when: "A interface tem navegação persistente, página/workspace e estados compartilhados de apresentação.",
    avoid: "Importar UI de volta no app-kit ou confundir estado visual com auth/server cache.",
    contracts: "Slots do shell, renderLink, disclosure controlado, identidade de rota e geração de operações locais.",
    accessibility: "Drawer com foco/Escape, scroll próprio e disclosure nomeado. CSS pertence ao host ou ao UI instalado.",
    loading: "Entrada direta independente do runtime UI; nenhuma dependência circular. CSS não é embutido no app-kit.",
    dependencies: ["React e React DOM 18 ou 19", "Radix Dialog", "Lucide"], css: baseCss,
    exampleHref: "/patterns/dashboard-shell", docsHref: docs("estrutura-template.md")
  },
  {
    id: "kanban", title: "Kanban e ordenação", status: "available", module: "uiux-base/kanban", exports: ["Kanban", "SortableList"],
    summary: "Movimento controlado e ordem em rascunho até confirmação, com overlay no host de tema.",
    when: "Mover itens entre etapas ou confirmar uma nova ordem sem persistência implícita.",
    avoid: "Importar no root por conveniência ou usar altura/scroll que recortam o último cartão.",
    contracts: "onMove emite posições; onReorder emite previousIds/orderedIds só na confirmação. Pending/rejeição são explícitos.",
    accessibility: "Alça acionável, teclado, alternativa sem drag, cancelamento e retorno de foco.",
    loading: "JS/d.ts/CSS separados; não entra no root ou nas rotas que não usam Kanban. Medições no checkpoint005.",
    dependencies: ["React e React DOM 18 ou 19", "@dnd-kit/core", "@dnd-kit/sortable", "@dnd-kit/utilities"], css: [...baseCss, "uiux-base/kanban.css"],
    exampleHref: "/patterns/kanban", docsHref: docs("kanban.md")
  },
  {
    id: "media", title: "Mídia progressiva", status: "available", module: "uiux-base/media", exports: ["MediaViewer", "ProgressiveVideo", "createMediaGroup"],
    summary: "Viewer controlado, gesto horizontal e vídeo poster-first com grupo de participantes.",
    when: "Galeria ou vídeo sob demanda com dimensões reservadas e fallback útil.",
    avoid: "Autoplay com áudio, hover como única ação ou coordenador global de todos os vídeos da página.",
    contracts: "index/onIndexChange, renderer genérico, prefetchSrc e políticas opt-in; grupo por instância estável.",
    accessibility: "Botões/teclado, pan/pinch preservados, pausa manual, reduced motion e foco restaurado.",
    loading: "JS/CSS opt-in sem motor ou peer novo; vídeo inicial sem src. Chunks e rede medidos no checkpoint007.",
    dependencies: ["React e React DOM 18 ou 19", "APIs nativas do navegador"], css: [...baseCss, "uiux-base/media.css"],
    exampleHref: "/patterns/media", docsHref: docs("media-and-gestures.md")
  },
  {
    id: "form-adapter", title: "Receita de validação de formulário", status: "recipe", module: "demo/forms", exports: [],
    summary: "Integração de Field com React Hook Form e Zod pertencente ao exemplo.",
    when: "Formulário precisa de validação e mensagens de fronteira estruturadas.",
    avoid: "Instalar RHF/Zod para usar Input ou importar schemas de produto na biblioteca.",
    contracts: "Valores/erros/submit/cancel do consumidor; simulação não prova rollback remoto.",
    accessibility: "Labels/erros ligados, foco de erro e controles coerentes durante envio.",
    loading: "Adapters carregados somente na rota FormsLab, ausentes do core.",
    dependencies: ["React Hook Form (demo)", "Zod (demo)"], css: baseCss,
    exampleHref: "/patterns/forms", docsHref: docs("forms-and-overlays.md")
  },
  {
    id: "state-recipe", title: "Receita de cache e editor", status: "recipe", module: "demo/state", exports: [],
    summary: "Inbox por conta, draft/histórico por recurso e escrita sintética com revisão.",
    when: "Há server cache, edição durante save, CAS, conflito ou resultado incerto.",
    avoid: "Undo de efeitos externos, retry automático de publicação ou usar abort como prova de rollback.",
    contracts: "Chave completa, intenção imutável, sessão fora da montagem e atividades de consulta/escrita distintas.",
    accessibility: "Feedback textual, recuperação que preserva draft e foco que acompanha a ação lógica.",
    loading: "Query apenas na rota StateLab. Reducer de conteúdo não exige Zustand/Zundo.",
    dependencies: ["TanStack Query (demo)"], css: baseCss,
    exampleHref: "/patterns/state", docsHref: docs("state-and-contracts.md")
  },
  {
    id: "next-recipe", title: "Receita de consumo Next", status: "recipe", module: "consumer/next", exports: [],
    summary: "Server entrega conteúdo e Client fornece renderer next/image pelo contrato genérico.",
    when: "O projeto consumidor já usa Next e precisa combinar SSR, mídia e interação.",
    avoid: "Importar Next no core ou anunciar um adapter Next publicável nesta versão.",
    contracts: "Dados serializáveis cruzam a fronteira; callbacks e grupo são criados no Client Component.",
    accessibility: "Conteúdo essencial no HTML inicial, dimensões/alt e navegação após hidratar.",
    loading: "Consumo Next isolado por tarball; CSS de mídia só no segmento opt-in. O link de exemplo abre uma composição Vite análoga; a prova Next real está documentada.",
    dependencies: ["Next/React/TypeScript no consumidor temporário"], css: [...baseCss, "uiux-base/media.css"],
    exampleHref: "/recipes/editorial", exampleLabel: "Ver composição editorial no demo", docsHref: docs("next-consumer.md")
  }
];

export const recipeLinks = [
  { href: "/recipes/operational", title: "Operacional", description: "Fila, filtros e movimento controlado com Kanban opt-in." },
  { href: "/recipes/commercial", title: "Comercial", description: "Comparação, perguntas e escolha guiada sem backend." },
  { href: "/recipes/editorial", title: "Editorial", description: "Conteúdo essencial e galeria progressiva sem identidade fixa." },
  { href: "/recipes/technology", title: "Tecnológica", description: "Guia por etapas e configuração local, sem motor 3D obrigatório." }
] as const;

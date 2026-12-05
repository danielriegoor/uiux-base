import {
  DashboardContent,
  DashboardShell,
  GuardNotice,
  RequireAccess,
  Sidebar,
  StatusBar,
  Topbar,
  WorkspaceStateNotice,
  createAppMetadata,
  createRouteNav,
  type NavigationItemInput,
  BlockedState,
  Button,
  Checkbox,
  DataTable,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  EmptyState,
  ErrorState,
  FieldGroup,
  FormSection,
  Input,
  KpiCard,
  LoadingState,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  StatusBadge,
  SubmitBar,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  ThemeToggle,
  ToastProvider,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  UiFoundationMark,
  toast,
  type DataTableProps,
  type StatusBadgeStatus,
  type ThemeToggleProps
} from "uiux-base";
import { workspaceConfig } from "@uiux-base/config";
import { ThemeLab } from "./ThemeLab";
import { lazy, Suspense, useEffect, useState } from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation
} from "react-router-dom";
import {
  demoMetrics,
  demoProjects,
  type DemoProject
} from "./fixtures";

const appMetadata = createAppMetadata({
  name: "Demo",
  packageName: "demo"
});

const FormsLab = lazy(() => import("./patterns/forms/FormsLab").then((module) => ({ default: module.FormsLab })));
const CollectionsLab = lazy(() => import("./patterns/collections/CollectionsLab").then((module) => ({ default: module.CollectionsLab })));
const KanbanLab = lazy(() => import("./patterns/kanban/KanbanLab").then((module) => ({ default: module.KanbanLab })));
const StateLab = lazy(() => import("./patterns/state/StateLab").then((module) => ({ default: module.StateLab })));
const MediaLab = lazy(() => import("./patterns/media/MediaLab").then((module) => ({ default: module.MediaLab })));
const CatalogPage = lazy(() => import("./catalog/CatalogPage").then((module) => ({ default: module.CatalogPage })));
const OperationalRecipe = lazy(() => import("./recipes/OperationalRecipe").then((module) => ({ default: module.OperationalRecipe })));
const CommercialRecipe = lazy(() => import("./recipes/CommercialRecipe").then((module) => ({ default: module.CommercialRecipe })));
const EditorialRecipe = lazy(() => import("./recipes/EditorialRecipe").then((module) => ({ default: module.EditorialRecipe })));
const TechnologyRecipe = lazy(() => import("./recipes/TechnologyRecipe").then((module) => ({ default: module.TechnologyRecipe })));

const navigation: { id: string; label: string; items: NavigationItemInput[] }[] = [
  {
    id: "library",
    label: "Biblioteca",
    items: [
      { href: "/catalog", label: "Catálogo" },
      { href: "/components", label: "Components" },
      { href: "/components/forms", label: "Forms" },
      { href: "/components/feedback", label: "Feedback" },
      { href: "/components/data-table", label: "Data table" },
      { href: "/components/themes", label: "Themes and cards" }
    ]
  },
  {
    id: "patterns",
    label: "Padroes de app",
    items: [
      { href: "/patterns/dashboard-shell", label: "Dashboard shell" },
      { href: "/patterns/forms", label: "Forms and overlays" },
      { href: "/patterns/collections", label: "Collections and Inbox" },
      { href: "/patterns/kanban", label: "Kanban and ordering" },
      { href: "/patterns/state", label: "Estado e contratos" },
      { href: "/patterns/media", label: "Mídia e gestos" },
      { href: "/patterns/states", label: "States" }
    ]
  },
  {
    id: "recipes",
    label: "Receitas",
    items: [
      { href: "/recipes/operational", label: "Receita operacional" },
      { href: "/recipes/commercial", label: "Receita comercial" },
      { href: "/recipes/editorial", label: "Receita editorial" },
      { href: "/recipes/technology", label: "Receita tecnológica" }
    ]
  }
];

const projectColumns: DataTableProps<DemoProject>["columns"] = [
  { accessorKey: "name", header: "Projeto" },
  { accessorKey: "organization", header: "Organizacao" },
  { accessorKey: "owner", header: "Owner" },
  {
    accessorKey: "status",
    cell: ({ row }) => {
      const status = row.original.status;
      const tone: StatusBadgeStatus =
        status === "Active" ? "success" : status === "Paused" ? "warning" : "danger";

      return <StatusBadge status={tone}>{status}</StatusBadge>;
    },
    header: "Status"
  },
  {
    accessorKey: "progress",
    cell: ({ row }) => `${row.original.progress}%`,
    header: "Progresso"
  }
];

function ComponentsPage() {
  return (
    <TooltipProvider delayDuration={0}>
      <DashboardContent
        description="Vitrine tecnica dos primitives, data display e feedback do pacote UI."
        title="Components"
      >
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {demoMetrics.slice(0, 4).map((metric) => (
              <KpiCard
                helperText={metric.helperText}
                key={metric.id}
                label={metric.label}
                trend={metric.trend}
                value={metric.value}
              />
            ))}
          </div>

          <Tabs defaultValue="actions">
            <TabsList aria-label="Componentes em destaque">
              <TabsTrigger value="actions">Acoes</TabsTrigger>
              <TabsTrigger value="badges">Badges</TabsTrigger>
              <TabsTrigger value="package">Package</TabsTrigger>
            </TabsList>

            <TabsContent value="actions">
              <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--ui-border-default)] bg-[var(--ui-surface-panel)] p-4">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button>Abrir dialog</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Confirmar exemplo</DialogTitle>
                      <DialogDescription>
                        Dialog generico para validar foco, leitura por screen
                        reader e fechamento por teclado.
                      </DialogDescription>
                    </DialogHeader>
                    <Select>
                      <SelectTrigger aria-label="Categoria de exemplo">
                        <SelectValue placeholder="Selecione uma categoria" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="review">Revisao</SelectItem>
                        <SelectItem value="planning">Planejamento</SelectItem>
                      </SelectContent>
                    </Select>
                    <DialogFooter>
                      <DialogClose asChild><Button variant="outline">Cancelar</Button></DialogClose>
                      <DialogClose asChild><Button>Confirmar</Button></DialogClose>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline">Mais acoes</Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuItem
                      onSelect={() => {
                        toast.success("Acao generica executada");
                      }}
                    >
                      Disparar toast
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button aria-label="Ajuda do exemplo" size="icon" variant="ghost">
                      ?
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Tooltip exportado pelo pacote UI</TooltipContent>
                </Tooltip>
              </div>
            </TabsContent>

            <TabsContent value="badges">
              <div className="flex flex-wrap gap-2 rounded-lg border border-[var(--ui-border-default)] bg-[var(--ui-surface-panel)] p-4">
                <StatusBadge status="success">Active</StatusBadge>
                <StatusBadge status="warning">Review</StatusBadge>
                <StatusBadge status="danger">Failed</StatusBadge>
                <StatusBadge status="info">Info</StatusBadge>
                <StatusBadge status="neutral">Neutral</StatusBadge>
              </div>
            </TabsContent>

            <TabsContent value="package">
              <div className="rounded-lg border border-[var(--ui-border-default)] bg-[var(--ui-surface-panel)] p-4">
                <UiFoundationMark />
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </DashboardContent>
    </TooltipProvider>
  );
}

function FormsPage() {
  return (
    <DashboardContent
      description="Campos genericos com labels persistentes, hints e barra de envio."
      title="Forms"
    >
      <FormSection
        description="Formulario sem submissao real. Troque o estado local por API quando houver backend."
        title="Registro generico"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <FieldGroup htmlFor="record-title" label="Titulo do registro">
            <Input id="record-title" placeholder="Registro exemplo" />
          </FieldGroup>
          <FieldGroup htmlFor="record-status" label="Status">
            <Select defaultValue="active">
              <SelectTrigger id="record-status">
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="review">Review</SelectItem>
                <SelectItem value="blocked">Blocked</SelectItem>
              </SelectContent>
            </Select>
          </FieldGroup>
        </div>
        <FieldGroup htmlFor="record-notes" label="Notas">
          <Textarea
            id="record-notes"
            placeholder="Notas curtas para demonstrar textarea"
          />
        </FieldGroup>
        <label className="flex min-h-11 items-center gap-2 text-sm text-[var(--ui-text-body)]">
          <Checkbox aria-label="Receber atualizacoes" />
          Receber atualizacoes deste registro
        </label>
        <SubmitBar cancelLabel="Cancelar" submitLabel="Salvar exemplo" />
      </FormSection>
    </DashboardContent>
  );
}

function FeedbackPage() {
  return (
    <DashboardContent
      description="Estados de feedback reutilizaveis para operacoes assincronas e dados ausentes."
      title="Feedback"
    >
      <div className="grid gap-4 xl:grid-cols-2">
        <LoadingState
          description="Use enquanto dados reais estiverem em transito."
          title="Carregando dados genericos"
        />
        <EmptyState
          action={<Button>Novo exemplo</Button>}
          description="Estado vazio com acao clara."
          title="Nenhum resultado generico"
        />
        <ErrorState
          action={<Button variant="outline">Tentar novamente</Button>}
          description="Erro de exemplo com recuperacao visivel."
          title="Falha simulada"
        />
        <BlockedState
          action={<Button variant="outline">Solicitar acesso</Button>}
          description="Bloqueio visual sem auth real."
          title="Area bloqueada"
        />
      </div>
    </DashboardContent>
  );
}

function DataTablePage() {
  return (
    <DashboardContent
      description="Tabela com busca, sorting, paginacao e acoes por linha."
      title="Data table"
    >
      <DataTable
        columns={projectColumns}
        data={demoProjects}
        initialPageSize={5}
        pageSizeOptions={[5, 10]}
        renderRowActions={(row) => (
          <Button size="sm" variant="outline">
            Abrir {row.original.name}
          </Button>
        )}
        tableDescription="Projetos ficticios para validar densidade, overflow e responsividade."
        tableLabel="Projetos genericos"
      />
    </DashboardContent>
  );
}

function DashboardShellPage() {
  return (
    <DashboardContent
      description="A propria demo usa DashboardShell, Sidebar, Topbar e StatusBar do app-kit."
      title="Dashboard shell"
    >
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-lg border border-[var(--ui-border-default)] bg-[var(--ui-surface-panel)] p-4 shadow-sm">
          <p className="text-sm font-medium text-[var(--ui-text-muted)]">Package</p>
          <h2 className="mt-2 text-lg font-semibold text-[var(--ui-text-strong)]">
            uiux-base-app-kit
          </h2>
          <p className="mt-2 text-sm leading-6 text-[var(--ui-text-body)]">
            Shell, navegacao e status bar ficam fora de qualquer dominio.
          </p>
        </section>
        <section className="rounded-lg border border-[var(--ui-border-default)] bg-[var(--ui-surface-panel)] p-4 shadow-sm">
          <p className="text-sm font-medium text-[var(--ui-text-muted)]">Rotas</p>
          <p className="mt-2 text-2xl font-semibold text-[var(--ui-text-strong)]">
            {navigation.reduce((count, group) => count + group.items.length, 0)}
          </p>
          <p className="mt-2 text-sm leading-6 text-[var(--ui-text-body)]">
            Todos os links sao rotas reais do React Router.
          </p>
        </section>
        <section className="rounded-lg border border-[var(--ui-border-default)] bg-[var(--ui-surface-panel)] p-4 shadow-sm">
          <p className="text-sm font-medium text-[var(--ui-text-muted)]">Workspace</p>
          <p className="mt-2 text-2xl font-semibold text-[var(--ui-text-strong)]">
            {workspaceConfig.packages.length}
          </p>
          <p className="mt-2 text-sm leading-6 text-[var(--ui-text-body)]">
            Pacotes reutilizados sem criar dependencia circular.
          </p>
        </section>
      </div>
    </DashboardContent>
  );
}

function StatesPage() {
  return (
    <DashboardContent
      description="Padroes visuais de guards e estados do app-kit com conteudo generico."
      title="States"
    >
      <div className="grid gap-4 xl:grid-cols-2">
        <RequireAccess status="loading">
          <p>Conteudo liberado</p>
        </RequireAccess>
        <RequireAccess status="denied">
          <p>Conteudo protegido</p>
        </RequireAccess>
        <WorkspaceStateNotice state="blocked" />
        <GuardNotice
          action={<Button variant="outline">Revisar acesso</Button>}
          description="Use este bloco quando uma feature depender de configuracao visual."
          title="Acesso visual bloqueado"
          variant="blocked"
        />
      </div>
    </DashboardContent>
  );
}

function DemoShell() {
  const location = useLocation();
  const isKanbanWorkspace = location.pathname === "/patterns/kanban";
  const [theme, setTheme] = useState<ThemeToggleProps["theme"]>("light");
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({ library: true, patterns: true });
  const groups = navigation.map((group) => ({
    label: group.label,
    disclosure: {
      expanded: expandedGroups[group.id] ?? true,
      onExpandedChange: (expanded: boolean) => setExpandedGroups((current) => ({ ...current, [group.id]: expanded }))
    },
    items: createRouteNav(group.items, location.pathname)
  }));

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.uiTheme = theme;
    return () => { delete root.dataset.uiTheme; };
  }, [theme]);

  return (
    <DashboardShell
      layout={["/patterns/dashboard-shell", "/patterns/kanban"].includes(location.pathname) ? "workspace" : "page"}
      mainClassName={isKanbanWorkspace ? "py-2!" : undefined}
      mobileBrand="uiux-base demo"
      mobileNavigationDescription="Escolha uma secao da vitrine ou alterne o tema."
      sidebar={
        <Sidebar
          brand={
            <div className="flex items-center justify-between gap-2">
              <span>uiux-base demo</span>
              <ThemeToggle onThemeChange={setTheme} theme={theme} />
            </div>
          }
          groups={groups}
          renderLink={(item, { ariaCurrent, children, className }) => (
            <Link aria-current={ariaCurrent} className={className} to={item.href}>
              {children}
            </Link>
          )}
        />
      }
      statusBar={
        isKanbanWorkspace ? null : <StatusBar
          items={[
            { label: "App", value: appMetadata.packageName },
            { label: "Package", tone: "success", value: "uiux-base" },
            { label: "App kit", value: "uiux-base-app-kit" }
          ]}
        />
      }
      topbar={
        isKanbanWorkspace ? null : <Topbar
          description="Vitrine tecnica para validar packages reutilizaveis, estados e responsividade."
          eyebrow="Biblioteca modular"
          title="Demo app"
        />
      }
    >
      <Routes>
        <Route element={<Navigate replace to="/components" />} path="/" />
        <Route element={<ComponentsPage />} path="/components" />
        <Route element={<FormsPage />} path="/components/forms" />
        <Route element={<FeedbackPage />} path="/components/feedback" />
        <Route element={<DataTablePage />} path="/components/data-table" />
        <Route
          element={
            <DashboardContent description="Temas isolados, superfícies e portais sem identidade fixa." title="Themes and cards">
              <ThemeLab />
            </DashboardContent>
          }
          path="/components/themes"
        />
        <Route element={<DashboardShellPage />} path="/patterns/dashboard-shell" />
        <Route element={<Suspense fallback={<LoadingState title="Carregando formulário" />}><DashboardContent title="Formulários e overlays" description="Controles acessíveis e adapters apenas no consumidor."><FormsLab /></DashboardContent></Suspense>} path="/patterns/forms" />
        <Route element={<Suspense fallback={<LoadingState title="Carregando coleções" />}><DashboardContent title="Coleções e Inbox" description="Tabela remota controlada, filtros na URL e conversa sintética."><CollectionsLab /></DashboardContent></Suspense>} path="/patterns/collections" />
        <Route element={<Suspense fallback={<LoadingState title="Carregando quadro" />}><div className="h-full min-h-0 min-w-0"><KanbanLab /></div></Suspense>} path="/patterns/kanban" />
        <Route element={<Suspense fallback={<LoadingState title="Carregando receitas de estado" />}><DashboardContent title="Estado e contratos" description="Cache por conta, histórico de conteúdo e gravação simulada com revisão."><StateLab /></DashboardContent></Suspense>} path="/patterns/state" />
        <Route element={<Suspense fallback={<LoadingState title="Carregando laboratório de mídia" />}><DashboardContent title="Mídia progressiva" description="Galeria controlada e vídeo sob demanda, sem motor visual obrigatório."><MediaLab /></DashboardContent></Suspense>} path="/patterns/media" />
        <Route element={<StatesPage />} path="/patterns/states" />
        <Route element={<Suspense fallback={<LoadingState title="Carregando catálogo" />}><DashboardContent title="Catálogo de capacidades" description="Selecione por tarefa, contrato e dependências, mantendo a identidade no consumidor."><CatalogPage /></DashboardContent></Suspense>} path="/catalog" />
        <Route element={<Suspense fallback={<LoadingState title="Carregando receita" />}><DashboardContent title="Receita operacional" description="Fila controlada e ações locais, com Kanban somente nesta composição."><OperationalRecipe /></DashboardContent></Suspense>} path="/recipes/operational" />
        <Route element={<Suspense fallback={<LoadingState title="Carregando receita" />}><DashboardContent title="Receita comercial" description="Seções e escolha guiada, sem identidade de nicho obrigatória."><CommercialRecipe /></DashboardContent></Suspense>} path="/recipes/commercial" />
        <Route element={<Suspense fallback={<LoadingState title="Carregando receita" />}><DashboardContent title="Receita editorial" description="Conteúdo informativo e mídia progressiva nesta rota opt-in."><EditorialRecipe /></DashboardContent></Suspense>} path="/recipes/editorial" />
        <Route element={<Suspense fallback={<LoadingState title="Carregando receita" />}><DashboardContent title="Receita tecnológica" description="Guia e configuração gerada localmente, sem motor visual obrigatório."><TechnologyRecipe /></DashboardContent></Suspense>} path="/recipes/technology" />
        <Route element={<Navigate replace to="/components" />} path="*" />
      </Routes>
      <ToastProvider />
    </DashboardShell>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <DemoShell />
    </BrowserRouter>
  );
}

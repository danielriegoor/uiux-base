import { useEffect, useRef, useState } from "react";
import {
  Button, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
  Tabs, TabsContent, TabsList, TabsTrigger, ThemeScope, type ThemeScopeProps
} from "uiux-base";
import { Kanban, SortableList, type KanbanMoveIntent, type SortableListReorderIntent } from "uiux-base/kanban";
import "uiux-base/kanban.css";
import { applyLocalMove, sampleColumns, sampleOrder, type DemoCard, type DemoColumn } from "./kanban-fixture";

type Appearance = "neutral" | "a" | "b";
type Phase = "idle" | "pending" | "accepted" | "rejected";

const palettes: Record<Appearance, Pick<ThemeScopeProps, "theme" | "style">> = {
  neutral: { theme: "light" },
  a: {
    theme: "light",
    style: {
      "--ui-surface-panel": "#F0FAF8",
      "--ui-text-muted": "#5B6B82",
      "--ui-accent-solid": "#065F46",
      "--ui-accent-hover": "#134E4A",
      "--ui-on-accent": "#FFFFFF",
      "--ui-ring": "#087C5F",
      "--ui-radius-surface": "17px"
    }
  },
  b: {
    theme: "dark",
    style: {
      "--ui-surface-panel": "#1E1A2B",
      "--ui-accent-solid": "#E1C8F9",
      "--ui-accent-hover": "#E9D4FD",
      "--ui-on-accent": "#261333",
      "--ui-ring": "#D3AEFA",
      "--ui-radius-surface": "25px"
    }
  }
};

const rejection = "Movimento rejeitado na simulação. Posição original restaurada.";
const boardMessages: Record<Phase, string> = {
  idle: "",
  pending: "",
  accepted: "Movimento aceito na simulação.",
  rejected: ""
};

const wrapButton = "h-auto min-h-11 max-w-full whitespace-normal py-2";
const decisionMs = 650;

function renderMaterial(item: DemoCard) {
  return (
    <div className="min-w-0 wrap-anywhere">
      <p className="m-0 text-sm font-semibold text-[var(--ui-text-strong)]">{item.label}</p>
      <p className="m-0 text-xs leading-5 text-[var(--ui-text-muted)]">{item.note}</p>
    </div>
  );
}

type BoardControlsProps = {
  phase: Phase;
  rejectNext: boolean;
  onRejectNextChange: (checked: boolean) => void;
};

function BoardControls({ phase, rejectNext, onRejectNextChange }: BoardControlsProps) {
  return (
    <div className="flex min-w-0 shrink-0 flex-wrap items-center gap-x-3 gap-y-1">
      <label className="flex min-h-9 items-center gap-2 text-sm text-[var(--ui-text-body)]">
        <input
          checked={rejectNext}
          className="h-4 w-4 accent-[var(--ui-accent-solid)]"
          disabled={phase === "pending"}
          onChange={(event) => onRejectNextChange(event.currentTarget.checked)}
          type="checkbox"
        />
        Rejeitar próximo movimento
      </label>
    </div>
  );
}

function BoardExample({ columns, controls, heading, phase, onDraggingChange, onMove }: {
  columns: DemoColumn[];
  controls?: React.ReactNode;
  heading: string;
  phase: Phase;
  onDraggingChange?: (dragging: boolean) => void;
  onMove: (intent: KanbanMoveIntent) => void;
}) {
  return (
    <section aria-label={heading} className="flex h-full min-h-0 min-w-0 flex-col gap-2">
      {controls}
      <p
        aria-atomic="true"
        className={phase === "accepted" ? "m-0 shrink-0 text-sm text-[var(--ui-text-muted)]" : "sr-only"}
        role="status"
      >
        {boardMessages[phase]}
      </p>
      <div className="min-h-0 min-w-0 flex-1">
        <Kanban
          columns={columns}
          label="Fluxo de amostra"
          labels={{ pending: "Aguardando decisão local…" }}
          onDraggingChange={onDraggingChange}
          onMove={onMove}
          pending={phase === "pending"}
          rejected={phase === "rejected" ? rejection : undefined}
          renderCard={renderMaterial}
        />
      </div>
    </section>
  );
}

export type KanbanLabProps = {
  onMoveIntent?: (intent: KanbanMoveIntent) => void;
  onReorderIntent?: (intent: SortableListReorderIntent) => void;
};

export function KanbanLab({ onMoveIntent, onReorderIntent }: KanbanLabProps = {}) {
  const [appearance, setAppearance] = useState<Appearance>("neutral");
  const [demoView, setDemoView] = useState("board");
  const [columns, setColumns] = useState(sampleColumns);
  const [phase, setPhase] = useState<Phase>("idle");
  const [rejectNext, setRejectNext] = useState(false);
  const [ordered, setOrdered] = useState(sampleOrder);
  const [orderPhase, setOrderPhase] = useState<Phase>("idle");
  const dialogDragging = useRef(false);
  const moveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const orderTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (moveTimer.current !== null) clearTimeout(moveTimer.current);
    if (orderTimer.current !== null) clearTimeout(orderTimer.current);
  }, []);

  function move(intent: KanbanMoveIntent) {
    if (moveTimer.current !== null) return;
    const updated = applyLocalMove(columns, intent);
    if (updated === columns) return;
    const previous = columns;
    const reject = rejectNext;

    setRejectNext(false);
    setColumns(updated);
    setPhase("pending");
    moveTimer.current = setTimeout(() => {
      moveTimer.current = null;
      if (reject) setColumns(previous);
      setPhase(reject ? "rejected" : "accepted");
    }, decisionMs);
    onMoveIntent?.(intent);
  }

  function confirmOrder(intent: SortableListReorderIntent) {
    if (orderTimer.current !== null) return;
    const byId = new Map(ordered.map((item) => [item.id, item]));
    const next = intent.orderedIds.map((id) => byId.get(id)).filter((item): item is DemoCard => item !== undefined);
    if (next.length !== ordered.length) return;

    setOrderPhase("pending");
    orderTimer.current = setTimeout(() => {
      orderTimer.current = null;
      setOrdered(next);
      setOrderPhase("accepted");
    }, decisionMs);
    onReorderIntent?.(intent);
  }

  const board = { columns, onMove: move, onRejectNextChange: setRejectNext, phase, rejectNext };

  return (
    <ThemeScope
      className="flex h-full min-h-0 min-w-0 flex-col gap-1 rounded-lg bg-[var(--ui-surface-canvas)] p-1"
      preset="modern"
      {...palettes[appearance]}
    >
      <header className="flex min-w-0 shrink-0 flex-wrap items-center justify-between gap-2">
        <h1 className="m-0 min-w-0 wrap-anywhere text-xl font-semibold text-[var(--ui-text-strong)]">Quadro de amostra</h1>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <label className="flex min-h-11 min-w-0 flex-wrap items-center gap-2 text-sm text-[var(--ui-text-body)]">
            Tema do workspace
            <select
              className="h-11 max-w-full rounded-md border border-[var(--ui-border-control,var(--ui-border-strong))] bg-[var(--ui-surface-panel)] px-2 text-sm"
              onChange={(event) => setAppearance(event.currentTarget.value as Appearance)}
              value={appearance}
            >
              <option value="neutral">Neutro</option>
              <option value="a">Marca A</option>
              <option value="b">Marca B</option>
            </select>
          </label>
          <ThemeScope className="contents" preset="modern" {...palettes.b}>
            <Dialog onOpenChange={(open) => { if (!open) dialogDragging.current = false; }}>
              <DialogTrigger asChild>
                <Button className={wrapButton} variant="outline">Abrir quadro no diálogo</Button>
              </DialogTrigger>
              <DialogContent
                className="flex h-[calc(100dvh-2rem)] min-h-0 min-w-0 max-w-6xl flex-col gap-2 overflow-hidden p-3"
                onEscapeKeyDown={(event) => { if (dialogDragging.current) event.preventDefault(); }}
              >
                <DialogHeader className="shrink-0 pe-11">
                  <DialogTitle>Quadro no diálogo</DialogTitle>
                  <DialogDescription>Mesmo quadro do workspace, com a Marca B.</DialogDescription>
                </DialogHeader>
                <div className="min-h-0 min-w-0 flex-1">
                  <BoardExample
                    {...board}
                    controls={<BoardControls {...board} />}
                    heading="Quadro no diálogo"
                    onDraggingChange={(dragging) => { dialogDragging.current = dragging; }}
                  />
                </div>
              </DialogContent>
            </Dialog>
          </ThemeScope>
        </div>
      </header>
      <Tabs className="flex min-h-0 min-w-0 flex-1 flex-col gap-2" onValueChange={setDemoView} value={demoView}>
        <div className="flex min-w-0 shrink-0 flex-wrap items-center gap-2">
          <TabsList aria-label="Demonstrações do quadro" className="max-w-full">
            <TabsTrigger className="min-h-11" value="board">Quadro</TabsTrigger>
            <TabsTrigger className="min-h-11" value="sort">Ordenação</TabsTrigger>
          </TabsList>
          {demoView === "board" ? <BoardControls {...board} /> : null}
        </div>
        <TabsContent className="mt-0 min-h-0 min-w-0 flex-1" value="board">
          <BoardExample {...board} heading="Quadro no workspace" />
        </TabsContent>
        <TabsContent className="mt-0 min-h-0 min-w-0 flex-1 overflow-y-auto p-1" value="sort">
          <SortableList
            cancelLabel="Descartar ordem"
            confirmLabel="Confirmar ordem"
            items={ordered}
            label="Ordem de amostra"
            labels={{ pending: "Aguardando decisão local…" }}
            onReorder={confirmOrder}
            pending={orderPhase === "pending"}
            renderItem={renderMaterial}
          />
          <p aria-atomic="true" className="m-0 text-sm text-[var(--ui-text-muted)]" role="status">
            {orderPhase === "accepted" ? "Ordem aceita na simulação." : ""}
          </p>
        </TabsContent>
      </Tabs>
    </ThemeScope>
  );
}

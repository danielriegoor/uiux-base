import { DndContext, KeyboardCode, useDroppable, type DragEndEvent, type UniqueIdentifier } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useId, useMemo, useRef, useState, type ReactNode } from "react";
import type { PortalHost } from "uiux-base-app-kit";
import { cn } from "../lib/cn";
import { OrderingOverlay, SortableRow, dragInstructions, focusControl, orderingCollision, useCommittedLayoutEffect, useDraggingChange, useKeyboardDestination, useOrderingSensors, type DragTarget } from "./drag";

export type KanbanCard = { id: string; label?: string; disabled?: boolean };
export type KanbanColumn<Card extends KanbanCard> = {
  id: string;
  label: string;
  cards: readonly Card[];
  disabled?: boolean;
};
export type KanbanPosition = { columnId: string; index: number };
export type KanbanMoveIntent = { cardId: string; from: KanbanPosition; to: KanbanPosition };
export type KanbanProps<Card extends KanbanCard> = {
  columns: readonly KanbanColumn<Card>[];
  renderCard: (card: Card, context: { columnId: string; isOverlay: boolean }) => ReactNode;
  onMove: (intent: KanbanMoveIntent) => void;
  onDraggingChange?: (dragging: boolean) => void;
  label?: string;
  className?: string;
  pending?: boolean;
  rejected?: ReactNode;
  portalContainer?: PortalHost;
  labels?: { drag?: string; move?: string; up?: string; down?: string; pending?: string };
};

type CardLocation<Card extends KanbanCard> = { card: Card; column: KanbanColumn<Card>; index: number };
type MovingFocus = {
  id: string;
  sourceColumnId: string;
  targetColumnId: string;
  currentColumnId: string;
  source: HTMLElement;
  control: "handle" | "move";
};

const cardKey = (id: string) => `card:${id}`;
const columnKey = (id: string) => `column:${id}`;

function nextCard<Card extends KanbanCard>(cards: readonly Card[], index: number, direction: "before" | "after") {
  const candidates = direction === "before" ? cards.slice(0, index).reverse() : cards.slice(index + 1);
  return candidates.find((card) => !card.disabled);
}

function Lane({ id, label, disabled, cardIds, children }: {
  id: string;
  label: string;
  disabled?: boolean;
  cardIds: string[];
  children: ReactNode;
}) {
  const { isOver, setNodeRef } = useDroppable({ id: columnKey(id), data: { label, disabled, kind: "column" } satisfies DragTarget });
  return (
    <section
      aria-label={label}
      className={cn(
        "flex min-h-0 w-[min(17rem,calc(100vw-5rem))] min-w-0 shrink-0 flex-col rounded-[var(--ui-radius-surface,var(--radius-lg,0.5rem))] border border-[var(--ui-border-default)] bg-[var(--ui-surface-muted)]",
        isOver && !disabled && "border-[var(--ui-ring)]"
      )}
    >
      <h3 className="shrink-0 break-words px-3 py-2 text-sm font-semibold text-[var(--ui-text-strong)]">{label}</h3>
      <SortableContext items={cardIds} strategy={verticalListSortingStrategy}>
        <ol
          aria-label={label}
          className="flex min-h-0 flex-1 flex-col gap-2 overflow-x-hidden overflow-y-auto overscroll-y-contain px-2 pt-1 pb-2"
          data-ui-kanban-column={id}
          data-ui-order-scroll=""
          ref={setNodeRef}
        >
          {children}
        </ol>
      </SortableContext>
    </section>
  );
}

export function Kanban<Card extends KanbanCard>({
  columns, className, label = "Quadro", labels, onDraggingChange, onMove, pending = false, portalContainer, rejected, renderCard
}: KanbanProps<Card>) {
  const dndId = useId();
  const setDragging = useDraggingChange(onDraggingChange);
  const frame = useRef<HTMLElement>(null);
  const restoreFocus = useRef<MovingFocus | null>(null);
  const dragStart = useRef<KanbanPosition | null>(null);
  const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null);
  const keyboard = useKeyboardDestination();
  const cards = useMemo(() => new Map(columns.flatMap((column) => column.cards.map((card, index) => (
    [cardKey(card.id), { card, column, index }] as const
  )))), [columns]);
  const lanes = useMemo(() => new Map(columns.map((column) => [columnKey(column.id), column])), [columns]);
  const active = activeId === null ? undefined : cards.get(String(activeId));
  const sensors = useOrderingSensors((event, { active, context }) => {
    const { code } = event;
    const horizontal = code === KeyboardCode.Left || code === KeyboardCode.Right;
    if (!horizontal && code !== KeyboardCode.Up && code !== KeyboardCode.Down) return;
    event.preventDefault();

    const overId = String(keyboard.currentDestination.current ?? active);
    const current = cards.get(overId);
    const lane = current?.column ?? lanes.get(overId);
    if (!lane) return;
    let destination: string | undefined;
    if (horizontal) {
      const index = columns.indexOf(lane);
      const candidates = code === KeyboardCode.Left ? columns.slice(0, index).reverse() : columns.slice(index + 1);
      const targetLane = candidates.find((column) => !column.disabled);
      if (!targetLane) return;
      const sameRow = targetLane.cards[current?.index ?? 0];
      const targetCard = sameRow && !sameRow.disabled ? sameRow : targetLane.cards.find((card) => !card.disabled);
      destination = targetCard ? cardKey(targetCard.id) : columnKey(targetLane.id);
    } else {
      const index = current?.index ?? lane.cards.length;
      const targetCard = nextCard(lane.cards, index, code === KeyboardCode.Up ? "before" : "after");
      destination = targetCard ? cardKey(targetCard.id) : undefined;
    }
    const rect = destination && context.droppableRects.get(destination);
    if (!rect || !destination) return;
    keyboard.selectDestination(destination);
    return { x: rect.left, y: rect.top };
  });

  useCommittedLayoutEffect(() => {
    const focus = restoreFocus.current;
    const root = frame.current;
    if (!focus || !root) return;
    const focused = root.ownerDocument.activeElement;
    const location = cards.get(cardKey(focus.id));
    if (!location || (focused !== root.ownerDocument.body && focused !== focus.source)) {
      restoreFocus.current = null;
      return;
    }
    const columnId = location.column.id;
    if (columnId !== focus.currentColumnId) {
      focus.currentColumnId = columnId;
      if (columnId === focus.targetColumnId || columnId === focus.sourceColumnId) {
        focus.source = focusControl(root, focus.id, focus.control);
      }
    }
    if (!pending && (columnId === focus.targetColumnId || rejected)) restoreFocus.current = null;
  }, [cards, pending, rejected]);

  function moveCard(origin: CardLocation<Card>, destination: KanbanPosition, control: MovingFocus["control"]) {
    const target = lanes.get(columnKey(destination.columnId));
    if (pending || origin.card.disabled || origin.column.disabled || !target || target.disabled) return;
    if (origin.column.id === destination.columnId && origin.index === destination.index) return;

    const focused = frame.current?.ownerDocument.activeElement;
    if (origin.column.id !== destination.columnId && focused instanceof HTMLElement && focused.dataset.uiOrderId === origin.card.id) {
      restoreFocus.current = {
        id: origin.card.id, targetColumnId: target.id, sourceColumnId: origin.column.id, currentColumnId: origin.column.id,
        source: focused, control
      };
    }
    onMove({ cardId: origin.card.id, from: { columnId: origin.column.id, index: origin.index }, to: destination });
  }

  function stopDrag() {
    dragStart.current = null;
    if (!setDragging(false)) return false;
    setActiveId(null);
    keyboard.selectDestination(null);
    return true;
  }

  function dropCard({ active, activatorEvent, over }: DragEndEvent) {
    const start = dragStart.current;
    const destination = activatorEvent.type === "keydown" ? keyboard.currentDestination.current : over?.id;
    if (!stopDrag()) return;
    const origin = cards.get(String(active.id));
    if (!start || !origin || destination == null || start.columnId !== origin.column.id || start.index !== origin.index || destination === active.id) return;

    const card = cards.get(String(destination));
    if (card) {
      if (card.card.disabled) return;
      moveCard(origin, { columnId: card.column.id, index: card.index }, "handle");
      return;
    }

    const lane = lanes.get(String(destination));
    if (lane) {
      const index = lane.cards.length - Number(lane.id === origin.column.id);
      moveCard(origin, { columnId: lane.id, index }, "handle");
    }
  }

  return (
    <section aria-label={label} className={cn("ui-kanban-board flex h-full min-h-0 min-w-0 flex-col", className)} ref={frame} tabIndex={-1}>
      {pending ? <div className="shrink-0 text-sm text-[var(--ui-text-muted)]" role="status">{labels?.pending ?? "Movimento pendente"}</div> : null}
      {rejected ? <div className="shrink-0 text-sm text-[var(--ui-danger-solid)]" role="alert">{rejected}</div> : null}
      <DndContext
        accessibility={{
          screenReaderInstructions: dragInstructions,
          announcements: {
            onDragStart: ({ active }) => `Arrastando ${active.data.current?.label ?? "cartão"}.`,
            onDragOver: ({ over }) => over ? `Destino: ${over.data.current?.label ?? "posição disponível"}.` : "Fora do quadro.",
            onDragEnd: () => "Arraste encerrado.",
            onDragCancel: () => "Movimento cancelado."
          }
        }}
        collisionDetection={(args) => orderingCollision(args, keyboard.destination)}
        id={dndId}
        onDragCancel={stopDrag}
        onDragEnd={dropCard}
        onDragStart={({ active }) => {
          const origin = cards.get(String(active.id));
          if (!origin || !setDragging(true)) return;
          keyboard.selectDestination(null);
          dragStart.current = { columnId: origin.column.id, index: origin.index };
          setActiveId(active.id);
        }}
        sensors={sensors}
      >
        <div
          aria-label={`Rolagem horizontal de ${label}`}
          className="min-h-0 min-w-0 flex-1 overflow-x-auto overflow-y-hidden overscroll-x-contain focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--ui-ring)]"
          data-ui-kanban-scroll=""
          role="region"
          tabIndex={0}
        >
          <div className="flex h-full min-h-0 w-max min-w-full gap-3 px-1 pt-1 pb-2">
            {columns.map((column) => (
              <Lane cardIds={column.cards.map((card) => cardKey(card.id))} disabled={column.disabled} id={column.id} key={column.id} label={column.label}>
                {column.cards.map((card, index) => (
                  <SortableRow
                    actions={(
                      <select
                        aria-disabled={pending || undefined}
                        aria-label={`${labels?.move ?? "Mover"} ${card.label ?? card.id}`}
                        className="h-11 max-w-full rounded-[var(--ui-radius-control,var(--radius-md,0.375rem))] border border-[var(--ui-border-control,var(--ui-border-strong))] bg-[var(--ui-surface-panel)] px-2 text-sm text-[var(--ui-text-body)] disabled:opacity-50"
                        data-ui-order-control="move"
                        data-ui-order-id={card.id}
                        disabled={card.disabled || column.disabled}
                        onChange={(event) => {
                          const destination = event.currentTarget.value;
                          const origin = { card, column, index };
                          if (destination === "up" || destination === "down") {
                            const position = index + (destination === "up" ? -1 : 1);
                            const neighbor = column.cards[position];
                            if (neighbor && !neighbor.disabled) moveCard(origin, { columnId: column.id, index: position }, "move");
                            return;
                          }
                          const lane = lanes.get(destination);
                          if (lane && lane.id !== column.id) moveCard(origin, { columnId: lane.id, index: lane.cards.length }, "move");
                        }}
                        value=""
                      >
                        <option value="">{labels?.move ?? "Mover"}</option>
                        <option disabled={!column.cards[index - 1] || column.cards[index - 1].disabled} value="up">{labels?.up ?? "Subir"}</option>
                        <option disabled={!column.cards[index + 1] || column.cards[index + 1].disabled} value="down">{labels?.down ?? "Descer"}</option>
                        {columns.map((lane) => <option disabled={lane.disabled || lane.id === column.id} key={lane.id} value={columnKey(lane.id)}>{lane.label}</option>)}
                      </select>
                    )}
                    blocked={pending}
                    dragLabel={labels?.drag}
                    id={cardKey(card.id)}
                    itemId={card.id}
                    key={card.id}
                    target={{ kind: "card", label: card.label ?? card.id, disabled: card.disabled || column.disabled }}
                  >
                    {renderCard(card, { columnId: column.id, isOverlay: false })}
                  </SortableRow>
                ))}
              </Lane>
            ))}
          </div>
        </div>
        <OrderingOverlay container={portalContainer}>
          {active ? renderCard(active.card, { columnId: active.column.id, isOverlay: true }) : null}
        </OrderingOverlay>
      </DndContext>
    </section>
  );
}

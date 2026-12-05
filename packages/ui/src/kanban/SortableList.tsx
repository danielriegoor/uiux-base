import { DndContext, KeyboardCode, type DragEndEvent, type UniqueIdentifier } from "@dnd-kit/core";
import { SortableContext, arrayMove, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useId, useRef, useState, type ReactNode } from "react";
import type { PortalHost } from "uiux-base-app-kit";
import { Button } from "../components/ui/button";
import { cn } from "../lib/cn";
import { OrderingOverlay, SortableRow, dragInstructions, focusControl, orderingCollision, useDraggingChange, useKeyboardDestination, useOrderingSensors } from "./drag";

export type SortableListItem = { id: string; label?: string; disabled?: boolean };
export type SortableListReorderIntent = { previousIds: string[]; orderedIds: string[] };
export type SortableListProps<Item extends SortableListItem> = {
  items: readonly Item[];
  renderItem: (item: Item, context: { isOverlay: boolean }) => ReactNode;
  onReorder: (intent: SortableListReorderIntent) => void | Promise<void>;
  onDraggingChange?: (dragging: boolean) => void;
  label?: string;
  className?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  pending?: boolean;
  rejected?: ReactNode;
  portalContainer?: PortalHost;
  labels?: { drag?: string; up?: string; down?: string; pending?: string; failure?: string };
};

type Draft = SortableListReorderIntent & { itemId: string; participantIds: string[] };

const itemKey = (id: string) => `item:${id}`;

function sameOrder(first: readonly string[], second: readonly string[]) {
  return first.length === second.length && first.every((id, index) => second[index] === id);
}

export function SortableList<Item extends SortableListItem>({
  cancelLabel = "Cancelar", className, confirmLabel = "Confirmar", items, label = "Lista ordenável", labels,
  onDraggingChange, onReorder, pending = false, portalContainer, rejected, renderItem
}: SortableListProps<Item>) {
  const dndId = useId();
  const setDragging = useDraggingChange(onDraggingChange);
  const rootRef = useRef<HTMLElement>(null);
  const dragStart = useRef<string[] | null>(null);
  const inFlight = useRef(false);
  const [activeId, setActiveId] = useState<UniqueIdentifier | null>(null);
  const keyboard = useKeyboardDestination();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [failedOrder, setFailedOrder] = useState<string[] | null>(null);
  const canonicalIds = items.map((item) => item.id);
  const itemsById = new Map(items.map((item) => [item.id, item]));
  const draftIsCurrent = draft && sameOrder(draft.previousIds, canonicalIds) && draft.participantIds.every((id) => {
    const item = itemsById.get(id);
    return item !== undefined && !item.disabled;
  });
  if (draft && !draftIsCurrent) setDraft(null);
  if (failedOrder && !sameOrder(failedOrder, canonicalIds)) setFailedOrder(null);

  const orderedIds = draftIsCurrent ? draft.orderedIds : canonicalIds;
  const orderedItems = orderedIds.flatMap((id) => {
    const item = itemsById.get(id);
    return item ? [item] : [];
  });
  const active = activeId === null ? undefined : orderedItems.find((item) => itemKey(item.id) === activeId);
  const busy = confirming || pending;
  const failure = rejected ?? (failedOrder && (labels?.failure ?? "Não foi possível confirmar a ordem"));
  const sensors = useOrderingSensors((event, { active, context }) => {
    if (event.code !== KeyboardCode.Up && event.code !== KeyboardCode.Down) return;
    event.preventDefault();
    const overId = keyboard.currentDestination.current ?? active;
    const index = orderedItems.findIndex((item) => itemKey(item.id) === overId);
    if (index < 0) return;
    const candidates = event.code === KeyboardCode.Up ? orderedItems.slice(0, index).reverse() : orderedItems.slice(index + 1);
    const next = candidates.find((item) => !item.disabled);
    if (!next) return;
    const destination = itemKey(next.id);
    const rect = context.droppableRects.get(destination);
    if (!rect) return;
    keyboard.selectDestination(destination);
    return { x: rect.left, y: rect.top };
  });

  function reorderDraft(from: number, to: number, control?: HTMLElement) {
    const source = orderedItems[from];
    const target = orderedItems[to];
    if (busy || !source || !target || source.disabled || target.disabled || from === to) return;

    const nextIds = arrayMove(orderedIds, from, to);
    setFailedOrder(null);
    setDraft(sameOrder(canonicalIds, nextIds) ? null : {
      itemId: source.id,
      previousIds: canonicalIds,
      orderedIds: nextIds,
      participantIds: [...new Set([...(draft?.participantIds ?? []), source.id, target.id])]
    });
    if (control) {
      const following = orderedItems[to + Math.sign(to - from)];
      if (!following || following.disabled) restoreActionFocus(control, source.id);
    }
  }

  function stopDrag() {
    dragStart.current = null;
    if (!setDragging(false)) return false;
    setActiveId(null);
    keyboard.selectDestination(null);
    return true;
  }

  function dropItem({ active, activatorEvent, over }: DragEndEvent) {
    const start = dragStart.current;
    const destination = activatorEvent.type === "keydown" ? keyboard.currentDestination.current : over?.id;
    if (!stopDrag()) return;
    if (!start || destination == null || !sameOrder(start, orderedIds)) return;
    reorderDraft(
      orderedItems.findIndex((item) => itemKey(item.id) === active.id),
      orderedItems.findIndex((item) => itemKey(item.id) === destination)
    );
  }

  function restoreActionFocus(source: HTMLElement, itemId: string) {
    if (rootRef.current && source.ownerDocument.activeElement === source) focusControl(rootRef.current, itemId, "handle");
  }

  async function confirmOrder(source: HTMLElement) {
    if (busy || inFlight.current || !draftIsCurrent) return;
    const { itemId, previousIds, orderedIds } = draft;
    inFlight.current = true;
    setConfirming(true);
    try {
      const request = onReorder({ previousIds: [...previousIds], orderedIds: [...orderedIds] });
      if (request) await request;
    } catch {
      setFailedOrder(previousIds);
    } finally {
      inFlight.current = false;
      restoreActionFocus(source, itemId);
      setConfirming(false);
      setDraft(null);
    }
  }

  return (
    <section
      aria-label={label}
      className={cn("ui-sortable-list flex min-h-0 min-w-0 flex-col gap-2", className)}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.defaultPrevented || activeId !== null || busy || !draftIsCurrent) return;
        if (!(event.target instanceof Node) || !event.currentTarget.contains(event.target)) return;
        event.preventDefault();
        event.stopPropagation();
        setDraft(null);
      }}
      ref={rootRef}
      tabIndex={-1}
    >
      <DndContext
        accessibility={{
          screenReaderInstructions: dragInstructions,
          announcements: {
            onDragStart: ({ active }) => `Arrastando ${active.data.current?.label ?? "item"}.`,
            onDragOver: ({ over }) => over ? `Destino: ${over.data.current?.label ?? "posição disponível"}.` : "Fora da lista.",
            onDragEnd: () => "Arraste encerrado. Confirme a ordem para aplicar.",
            onDragCancel: () => "Movimento cancelado."
          }
        }}
        collisionDetection={(args) => orderingCollision(args, keyboard.destination)}
        id={dndId}
        onDragCancel={stopDrag}
        onDragEnd={dropItem}
        onDragStart={({ active }) => {
          if (!setDragging(true)) return;
          keyboard.selectDestination(null);
          dragStart.current = orderedIds;
          setActiveId(active.id);
        }}
        sensors={sensors}
      >
        <SortableContext items={orderedItems.map((item) => itemKey(item.id))} strategy={verticalListSortingStrategy}>
          <ol aria-label={label} className="flex min-h-0 min-w-0 flex-col gap-2 overflow-y-auto p-1" data-ui-order-scroll="">
            {orderedItems.map((item, index) => {
              const itemLabel = item.label ?? item.id;
              const previous = orderedItems[index - 1];
              const next = orderedItems[index + 1];
              return (
                <SortableRow
                  actions={(
                    <>
                      <Button aria-disabled={busy || undefined} aria-label={`${labels?.up ?? "Subir"} ${itemLabel}`} className="min-h-11 min-w-11" disabled={item.disabled || !previous || previous.disabled} onClick={(event) => reorderDraft(index, index - 1, event.currentTarget)} size="icon" variant="ghost">
                        <ArrowUp aria-hidden="true" className="size-4" />
                      </Button>
                      <Button aria-disabled={busy || undefined} aria-label={`${labels?.down ?? "Descer"} ${itemLabel}`} className="min-h-11 min-w-11" disabled={item.disabled || !next || next.disabled} onClick={(event) => reorderDraft(index, index + 1, event.currentTarget)} size="icon" variant="ghost">
                        <ArrowDown aria-hidden="true" className="size-4" />
                      </Button>
                    </>
                  )}
                  blocked={busy}
                  dragLabel={labels?.drag}
                  id={itemKey(item.id)}
                  itemId={item.id}
                  key={item.id}
                  target={{ kind: "item", label: itemLabel, disabled: item.disabled }}
                >
                  {renderItem(item, { isOverlay: false })}
                </SortableRow>
              );
            })}
          </ol>
        </SortableContext>
        <OrderingOverlay container={portalContainer}>
          {active ? renderItem(active, { isOverlay: true }) : null}
        </OrderingOverlay>
      </DndContext>
      {busy ? <div className="text-sm text-[var(--ui-text-muted)]" role="status">{labels?.pending ?? "Confirmando ordem"}</div> : null}
      {failure ? <div className="text-sm text-[var(--ui-danger-solid)]" role="alert">{failure}</div> : null}
      <div className="flex flex-wrap justify-end gap-2">
        <Button aria-disabled={busy || undefined} disabled={!draftIsCurrent && !confirming} onClick={(event) => {
          if (!draftIsCurrent || busy) return;
          restoreActionFocus(event.currentTarget, draft.itemId);
          setDraft(null);
        }} variant="outline">{cancelLabel}</Button>
        <Button aria-disabled={busy || undefined} disabled={!draftIsCurrent && !confirming} onClick={(event) => {
          void confirmOrder(event.currentTarget);
        }}>{confirmLabel}</Button>
      </div>
    </section>
  );
}

import {
  DragOverlay, KeyboardCode, KeyboardSensor, PointerSensor, closestCenter, pointerWithin, useSensor, useSensors,
  type CollisionDetection, type KeyboardCoordinateGetter, type UniqueIdentifier
} from "@dnd-kit/core";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { usePortalHost, type PortalHost } from "uiux-base-app-kit";
import { Button } from "../components/ui/button";
import { cn } from "../lib/cn";

export const dragInstructions = {
  draggable: "Pressione Espaço ou Enter para pegar. Use as setas para mover, Espaço ou Enter para soltar, Escape ou Tab para cancelar."
};

export const tileClass = "min-w-0 rounded-[var(--ui-radius-surface,var(--radius-lg,0.5rem))] border border-[var(--ui-border-default)] bg-[var(--ui-surface-panel)] p-2 text-[var(--ui-text-strong)]";

export type DragTarget = { label: string; disabled?: boolean; kind: "card" | "column" | "item" };

export const useCommittedLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function useKeyboardDestination() {
  const currentDestination = useRef<string | null>(null);
  const [destination, setDestination] = useState<string | null>(null);

  useCommittedLayoutEffect(() => () => { currentDestination.current = null; }, []);

  function selectDestination(next: string | null) {
    currentDestination.current = next;
    setDestination(next);
  }

  return { currentDestination, destination, selectDestination };
}

export function useDraggingChange(onDraggingChange: ((dragging: boolean) => void) | undefined) {
  const callback = useRef(onDraggingChange);
  const dragging = useRef(false);
  const mounted = useRef(false);

  useCommittedLayoutEffect(() => { callback.current = onDraggingChange; }, [onDraggingChange]);
  useCommittedLayoutEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (dragging.current) {
        dragging.current = false;
        callback.current?.(false);
      }
    };
  }, []);

  return (next: boolean) => {
    if (!mounted.current || dragging.current === next) return false;
    dragging.current = next;
    callback.current?.(next);
    return true;
  };
}

export function useOrderingSensors(coordinateGetter: KeyboardCoordinateGetter) {
  return useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter,
      keyboardCodes: {
        start: [KeyboardCode.Space, KeyboardCode.Enter],
        end: [KeyboardCode.Space, KeyboardCode.Enter],
        cancel: [KeyboardCode.Esc, KeyboardCode.Tab]
      },
      scrollBehavior: "auto"
    })
  );
}

export function orderingCollision(args: Parameters<CollisionDetection>[0], keyboardTarget: UniqueIdentifier | null) {
  const point = args.pointerCoordinates;
  if (point) {
    const getTarget = (id: UniqueIdentifier) => args.droppableContainers.find((entry) => entry.id === id);
    const hits = pointerWithin(args).flatMap((hit) => {
      const node = getTarget(hit.id)?.node.current;
      const visible = [node?.closest("[data-ui-order-scroll]"), node?.closest("[data-ui-kanban-scroll]")].every((viewport) => {
        if (!viewport) return true;
        const rect = viewport.getBoundingClientRect();
        return point.x >= rect.left && point.x <= rect.right && point.y >= rect.top && point.y <= rect.bottom;
      });
      return visible ? [hit] : [];
    });
    const itemHits = hits.filter(({ id }) => getTarget(id)?.data.current?.kind !== "column");
    return itemHits.length ? itemHits : hits;
  }
  if (keyboardTarget !== null) {
    return args.droppableContainers.some(({ id }) => id === keyboardTarget) ? [{ id: keyboardTarget }] : [];
  }
  return closestCenter(args);
}

export function OrderingOverlay({ children, container }: { children: ReactNode; container?: PortalHost }) {
  const scopedHost = usePortalHost(container);
  const host = scopedHost === undefined && typeof document !== "undefined" ? document.body : scopedHost;
  if (!host) return null;

  return createPortal(
    <DragOverlay dropAnimation={null} style={{
      pointerEvents: "none",
      zIndex: "calc(var(--ui-layer-overlay,var(--ui-legacy-layer-overlay,50)) + 1)"
    }}>
      {children == null ? null : (
        <div
          aria-hidden="true"
          className={cn(tileClass, "pointer-events-none select-none shadow-lg")}
          data-ui-drag-overlay=""
          ref={(node) => node?.setAttribute("inert", "")}
        >
          {children}
        </div>
      )}
    </DragOverlay>,
    host
  );
}

export function focusControl(root: HTMLElement, id: string, control: "handle" | "move") {
  const controls = root.querySelectorAll<HTMLElement>("[data-ui-order-control]");
  const target = Array.from(controls).find((element) => (
    element.dataset.uiOrderControl === control && element.dataset.uiOrderId === id
  ));
  const focusable = target && !target.matches(":disabled") ? target : root;
  focusable.focus({ preventScroll: true });
  return focusable;
}

export function SortableRow({
  id, itemId, target, blocked, children, actions, dragLabel = "Arrastar"
}: {
  id: UniqueIdentifier;
  itemId: string;
  target: DragTarget;
  blocked: boolean;
  children: ReactNode;
  actions: ReactNode;
  dragLabel?: string;
}) {
  const { attributes, listeners, isDragging, setActivatorNodeRef, setNodeRef, transform, transition } = useSortable({
    id,
    data: target,
    disabled: { draggable: blocked || Boolean(target.disabled), droppable: false }
  });

  return (
    <li
      className={cn(tileClass, "shrink-0 motion-reduce:transition-none!", isDragging && "opacity-40")}
      data-ui-order-item={itemId}
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <div className="flex min-w-0 items-start gap-2">
        <Button
          {...attributes}
          {...listeners}
          aria-disabled={blocked || target.disabled || undefined}
          aria-label={`${dragLabel} ${target.label}`}
          className="min-h-11 min-w-11 shrink-0 touch-none cursor-grab active:cursor-grabbing"
          data-ui-order-control="handle"
          data-ui-order-id={itemId}
          disabled={target.disabled}
          ref={setActivatorNodeRef}
          size="icon"
          variant="ghost"
        >
          <GripVertical aria-hidden="true" className="size-4" />
        </Button>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
      <div className="mt-1 flex min-w-0 flex-wrap items-center justify-end gap-1">{actions}</div>
    </li>
  );
}

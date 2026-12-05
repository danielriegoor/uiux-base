import { useCallback, useEffect, useRef, type MouseEvent, type TouchEvent as ReactTouchEvent } from "react";

type TouchStart = { id: number; x: number; y: number };
type ResidualClick = { until: number; start: TouchStart; end: { x: number; y: number } };

const maxClickDelay = 450;
const clickTolerance = 20;

export function useViewerSwipe(threshold: number, onSwipe: (direction: -1 | 1) => void) {
  const start = useRef<TouchStart | null>(null);
  const residual = useRef<ResidualClick | null>(null);
  const removeTouchListeners = useRef<(() => void) | null>(null);

  const discardTouch = useCallback(() => {
    start.current = null;
    removeTouchListeners.current?.();
    removeTouchListeners.current = null;
  }, []);

  useEffect(() => discardTouch, [discardTouch]);

  return {
    onTouchStart(event: ReactTouchEvent<HTMLDivElement>) {
      if (!(event.target instanceof Node) || !event.currentTarget.contains(event.target)) return;
      discardTouch();
      residual.current = null;
      const touch = event.touches[0];
      if (!touch || event.touches.length !== 1) return;

      const origin = { id: touch.identifier, x: touch.clientX, y: touch.clientY };
      start.current = origin;
      const viewport = event.currentTarget;
      const { ownerDocument } = viewport;
      const capture = { capture: true, passive: true };
      function cancelIfAnotherFinger(touched: TouchEvent) {
        if (touched.touches.length !== 1 || touched.touches[0]?.identifier !== origin.id) discardTouch();
      }
      function cancelIfOutside(ended: TouchEvent) {
        if (!(ended.target instanceof Node) || !viewport.contains(ended.target)) discardTouch();
      }
      ownerDocument.addEventListener("touchstart", cancelIfAnotherFinger, capture);
      ownerDocument.addEventListener("touchend", cancelIfOutside, capture);
      ownerDocument.addEventListener("touchcancel", discardTouch, capture);
      removeTouchListeners.current = () => {
        ownerDocument.removeEventListener("touchstart", cancelIfAnotherFinger, true);
        ownerDocument.removeEventListener("touchend", cancelIfOutside, true);
        ownerDocument.removeEventListener("touchcancel", discardTouch, true);
      };
    },
    onTouchMove(event: ReactTouchEvent<HTMLDivElement>) {
      if (event.touches.length !== 1 || event.touches[0]?.identifier !== start.current?.id) discardTouch();
    },
    onTouchCancel: discardTouch,
    onTouchEnd(event: ReactTouchEvent<HTMLDivElement>) {
      const origin = start.current;
      discardTouch();
      const touch = event.changedTouches[0];
      if (!origin || event.touches.length || event.changedTouches.length !== 1 || !touch || touch.identifier !== origin.id) return;

      const dx = touch.clientX - origin.x;
      const dy = touch.clientY - origin.y;
      if (Math.abs(dx) < threshold || Math.abs(dx) <= Math.abs(dy)) return;
      residual.current = { until: Date.now() + maxClickDelay, start: origin, end: { x: touch.clientX, y: touch.clientY } };
      if (event.cancelable) event.preventDefault();
      onSwipe(dx < 0 ? 1 : -1);
    },
    onClickCapture(event: MouseEvent<HTMLDivElement>) {
      const click = residual.current;
      if (!click || event.detail === 0) return;
      if (!(event.target instanceof Node) || !event.currentTarget.contains(event.target)) return;
      const native = event.nativeEvent as MouseEvent<HTMLDivElement>["nativeEvent"] & {
        pointerType?: string;
        sourceCapabilities?: { firesTouchEvents?: boolean };
      };
      if (native.pointerType === "mouse" || native.pointerType === "pen" || native.sourceCapabilities?.firesTouchEvents === false) return;
      residual.current = null;
      if (Date.now() > click.until) return;
      const nearTouch = [click.start, click.end].some(({ x, y }) => Math.hypot(event.clientX - x, event.clientY - y) <= clickTolerance);
      if (!nearTouch) return;
      event.preventDefault();
      event.stopPropagation();
    }
  };
}

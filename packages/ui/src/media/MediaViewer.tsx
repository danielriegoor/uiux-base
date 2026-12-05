import { useEffect, useRef, useState, type ReactNode } from "react";
import { MediaFrame, type MediaFrameImageProps, type MediaFrameProps } from "../components/surfaces/MediaFrame";
import { Button } from "../components/ui/button";
import { cn } from "../lib/cn";
import { useInViewport, useMediaEnvironment, useMediaLayoutEffect } from "./media-environment";
import { useViewerPrefetch } from "./viewer-prefetch";
import { useViewerSwipe } from "./viewer-swipe";

export type MediaViewerItem = Pick<MediaFrameProps, "alt" | "src" | "dimensions" | "fit" | "position" | "ratio"> & {
  id: string;
  prefetchSrc?: string;
};

export type MediaViewerReason = "button" | "keyboard" | "swipe" | "rotation";

type ViewerLabels = { viewport?: string; previous?: string; next?: string; play?: string; pause?: string; retry?: string; error?: string };

export type MediaViewerProps<Item extends MediaViewerItem> = {
  items: readonly Item[];
  index: number;
  onIndexChange: (index: number, reason: MediaViewerReason) => void;
  renderImage?: (props: MediaFrameImageProps, item: Item) => ReactNode;
  rotation?: { intervalMs: number; defaultPlaying?: boolean };
  prefetchNext?: boolean;
  swipeThreshold?: number;
  label?: string;
  className?: string;
  labels?: ViewerLabels;
};

function ViewerSlide<Item extends MediaViewerItem>({ item, labels, renderImage, onRetry }: {
  item: Item;
  labels?: ViewerLabels;
  renderImage?: MediaViewerProps<Item>["renderImage"];
  onRetry: () => void;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <MediaFrame
      alt={item.alt}
      dimensions={item.dimensions}
      fit={item.fit}
      imageProps={{ onError: () => setFailed(true) }}
      position={item.position}
      ratio={item.ratio}
      renderImage={(props) => failed ? (
        <div className="absolute inset-0 grid content-center justify-items-center gap-2 overflow-y-auto p-2 text-center">
          <span className="text-sm text-[var(--ui-text-body)]" role="alert">{labels?.error ?? "Não foi possível carregar esta mídia."}</span>
          <Button onClick={() => { onRetry(); setFailed(false); }} size="sm" variant="outline">{labels?.retry ?? "Tentar novamente"}</Button>
        </div>
      ) : renderImage ? renderImage(props, item) : <img {...props} />}
      src={item.src}
    />
  );
}

export function MediaViewer<Item extends MediaViewerItem>({
  className, index, items, label = "Visualizador de mídia", labels, onIndexChange,
  prefetchNext = false, renderImage, rotation, swipeThreshold = 48
}: MediaViewerProps<Item>) {
  const viewport = useRef<HTMLDivElement>(null);
  const notifyRotation = useRef(onIndexChange);
  const inViewport = useInViewport(viewport);
  const { pageVisible, reducedMotion, saveData } = useMediaEnvironment();
  const [rotationRequested, setRotationRequested] = useState(Boolean(rotation?.defaultPlaying));
  const currentIndex = Math.max(0, Math.min(items.length - 1, Number.isFinite(index) ? Math.trunc(index) : 0));
  const item = items[currentIndex];
  const next = items[currentIndex + 1];
  const canPrevious = currentIndex > 0;
  const canNext = Boolean(next);
  const interval = rotation?.intervalMs ?? 0;
  const hasRotation = interval > 0 && Number.isFinite(interval);
  const rotating = hasRotation && rotationRequested && canNext && inViewport && pageVisible && !reducedMotion;
  useViewerPrefetch(next?.id, next?.prefetchSrc ?? next?.src, prefetchNext && inViewport && pageVisible && !saveData);

  function navigate(offset: -1 | 1, reason: MediaViewerReason) {
    const nextIndex = currentIndex + offset;
    if (nextIndex >= 0 && nextIndex < items.length) onIndexChange(nextIndex, reason);
  }

  const threshold = swipeThreshold > 0 && Number.isFinite(swipeThreshold) ? swipeThreshold : 48;
  const swipe = useViewerSwipe(threshold, (direction) => navigate(direction, "swipe"));

  useMediaLayoutEffect(() => { notifyRotation.current = onIndexChange; }, [onIndexChange]);

  useEffect(() => {
    if (!rotating) return;
    const timer = setTimeout(() => {
      if (!document.hidden && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        notifyRotation.current(currentIndex + 1, "rotation");
      }
    }, interval);
    return () => clearTimeout(timer);
  }, [currentIndex, interval, rotating]);

  return (
    <section aria-label={label} className={cn("ui-media-viewer flex min-w-0 flex-col gap-2", className)}>
      <div
        {...swipe}
        aria-label={labels?.viewport ?? "Mídia atual"}
        className="min-w-0 rounded-[var(--ui-radius-media,var(--radius-lg,0.5rem))] [touch-action:pan-y_pinch-zoom] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-ring)]"
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            navigate(event.key === "ArrowLeft" ? -1 : 1, "keyboard");
          }
        }}
        ref={viewport}
        role="group"
        tabIndex={0}
      >
        {item ? <ViewerSlide item={item} key={JSON.stringify([item.id, item.src])} labels={labels} onRetry={() => viewport.current?.focus()} renderImage={renderImage} /> : null}
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Button disabled={!canPrevious} onClick={() => navigate(-1, "button")} variant="outline">{labels?.previous ?? "Anterior"}</Button>
        <Button disabled={!canNext} onClick={() => navigate(1, "button")} variant="outline">{labels?.next ?? "Próximo"}</Button>
        {hasRotation && items.length > 1 ? (
          <Button disabled={!canNext && !rotationRequested} onClick={() => setRotationRequested((current) => !current)} variant="ghost">
            {rotationRequested ? labels?.pause ?? "Pausar rotação" : labels?.play ?? "Reproduzir rotação"}
          </Button>
        ) : null}
        <p aria-live={rotating ? "off" : "polite"} className="text-sm text-[var(--ui-text-muted)]" role="status">
          {item ? currentIndex + 1 : 0} de {items.length}
        </p>
      </div>
    </section>
  );
}

import { useEffect, useRef } from "react";

export function useViewerPrefetch(id: string | undefined, src: string | undefined, enabled: boolean) {
  const loaded = useRef(new Set<string>());

  useEffect(() => {
    if (!enabled || !id || !src) return;
    const key = JSON.stringify([id, src]);
    if (loaded.current.has(key)) return;

    const controller = new AbortController();
    const { signal } = controller;
    queueMicrotask(() => {
      if (signal.aborted || loaded.current.has(key)) return;
      const image = new Image();
      function release() {
        image.onload = null;
        image.onerror = null;
        signal.removeEventListener("abort", cancel);
      }
      function cancel() {
        release();
        image.removeAttribute("src");
      }
      image.onload = () => {
        if (!signal.aborted) loaded.current.add(key);
        release();
      };
      image.onerror = release;
      signal.addEventListener("abort", cancel, { once: true });
      image.src = src;
    });

    return () => controller.abort();
  }, [enabled, id, src]);
}

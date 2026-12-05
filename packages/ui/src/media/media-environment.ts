import { useEffect, useLayoutEffect, useState, useSyncExternalStore, type RefObject } from "react";

const hidden = 1;
const reduced = 2;
const savingData = 4;
const motionQuery = "(prefers-reduced-motion: reduce)";

type Connection = Partial<EventTarget> & { saveData?: boolean };

function getConnection() {
  return (navigator as Navigator & { connection?: Connection }).connection;
}

function subscribe(listener: () => void) {
  const motion = window.matchMedia?.(motionQuery);
  const connection = getConnection();
  document.addEventListener("visibilitychange", listener);
  motion?.addEventListener?.("change", listener);
  connection?.addEventListener?.("change", listener);
  return () => {
    document.removeEventListener("visibilitychange", listener);
    motion?.removeEventListener?.("change", listener);
    connection?.removeEventListener?.("change", listener);
  };
}

function getSnapshot() {
  return (document.hidden ? hidden : 0) | (window.matchMedia?.(motionQuery).matches ? reduced : 0) |
    (getConnection()?.saveData ? savingData : 0);
}

export function useMediaEnvironment() {
  const flags = useSyncExternalStore(subscribe, getSnapshot, () => hidden);
  return { pageVisible: !(flags & hidden), reducedMotion: Boolean(flags & reduced), saveData: Boolean(flags & savingData) };
}

export const useMediaLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function useInViewport(ref: RefObject<Element>) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const target = ref.current;
    if (!target || typeof IntersectionObserver === "undefined") return;
    let observing = true;
    const observer = new IntersectionObserver((entries) => {
      if (!observing) return;
      for (let index = entries.length - 1; index >= 0; index -= 1) {
        const entry = entries[index];
        if (entry.target === target) {
          setVisible(entry.isIntersecting);
          break;
        }
      }
    });
    observer.observe(target);
    return () => {
      observing = false;
      observer.disconnect();
    };
  }, [ref]);
  return visible;
}

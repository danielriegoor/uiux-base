/** Resolve a direct URL whose fragment target arrives after the SPA's lazy route.
 * Runs once at bootstrap; POP/reload restoration and subsequent user intent stay native.
 */
export function restoreInitialFragment(
  view: Window & typeof globalThis = window,
  navigationType: PerformanceNavigationTiming["type"] =
    (view.performance.getEntriesByType?.("navigation")[0] as PerformanceNavigationTiming | undefined)?.type ?? "navigate"
) {
  let id: string;
  try { id = decodeURIComponent(view.location.hash.slice(1)); }
  catch { return () => {}; }
  if (!id || navigationType !== "navigate") return () => {};

  const initialUrl = view.location.href;
  const events = ["popstate", "hashchange", "pointerdown", "wheel", "keydown"] as const;
  let stopped = false;
  let frame: number | undefined;
  const observer = new view.MutationObserver(check);

  function stop() {
    stopped = true;
    observer.disconnect();
    if (frame !== undefined) view.cancelAnimationFrame(frame);
    for (const event of events) view.removeEventListener(event, stop, true);
  }

  function check() {
    if (stopped || frame !== undefined) return;
    if (view.location.href !== initialUrl) { stop(); return; }
    const target = view.document.getElementById(id);
    if (!target) return;
    observer.disconnect();
    frame = view.requestAnimationFrame(() => {
      if (stopped) return;
      stop();
      if (view.location.href !== initialUrl || !target.isConnected) return;
      const active = view.document.activeElement;
      if (active && active !== view.document.body && active !== view.document.documentElement) return;
      target.scrollIntoView({ block: "start", behavior: "instant" });
      const temporaryTabIndex = !target.hasAttribute("tabindex");
      const restoreTabIndex = () => { if (temporaryTabIndex) target.removeAttribute("tabindex"); };
      if (temporaryTabIndex) target.tabIndex = -1;
      target.addEventListener("blur", restoreTabIndex, { once: true });
      target.focus({ preventScroll: true });
      if (view.document.activeElement !== target) restoreTabIndex();
    });
  }

  for (const event of events) view.addEventListener(event, stop, { capture: true, passive: true });
  observer.observe(view.document.documentElement, { childList: true, subtree: true });
  check();
  return stop;
}

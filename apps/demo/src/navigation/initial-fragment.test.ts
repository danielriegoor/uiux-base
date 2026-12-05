import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { restoreInitialFragment } from "./initial-fragment";

let frames: FrameRequestCallback[];
beforeEach(() => {
  frames = [];
  window.history.replaceState({}, "", "/recipes/editorial#editorial-gallery");
  document.body.innerHTML = "<div id='root'></div>";
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => { frames.push(callback); return frames.length; });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
});
afterEach(() => { vi.restoreAllMocks(); document.body.innerHTML = ""; });

async function addTarget() {
  const heading = document.createElement("h3");
  heading.id = "editorial-gallery";
  heading.textContent = "Galeria de referências";
  heading.scrollIntoView = vi.fn();
  document.getElementById("root")!.append(heading);
  await Promise.resolve();
  return heading;
}

it("resolves the cold fragment after lazy content mounts, once, without animation", async () => {
  const dispose = restoreInitialFragment(window, "navigate");
  const heading = await addTarget();
  expect(frames).toHaveLength(1);
  frames[0](0);
  expect(heading.scrollIntoView).toHaveBeenCalledWith({ block: "start", behavior: "instant" });
  expect(heading).toHaveFocus();
  heading.blur();
  expect(heading).not.toHaveAttribute("tabindex");
  await addTarget();
  expect(frames).toHaveLength(1);
  dispose();
});

it.each(["reload", "back_forward"] as const)("preserves native %s restoration", async (type) => {
  const dispose = restoreInitialFragment(window, type);
  const heading = await addTarget();
  expect(frames).toHaveLength(0);
  expect(heading.scrollIntoView).not.toHaveBeenCalled();
  dispose();
});

it.each(["popstate", "pointerdown", "wheel", "keydown"])("cancels pending work on %s", async (type) => {
  const dispose = restoreInitialFragment(window, "navigate");
  window.dispatchEvent(new Event(type));
  const heading = await addTarget();
  expect(frames).toHaveLength(0);
  expect(heading.scrollIntoView).not.toHaveBeenCalled();
  dispose();
});

it("does not scroll a target from a different URL or a cancelled frame", async () => {
  const dispose = restoreInitialFragment(window, "navigate");
  const heading = await addTarget();
  window.history.pushState({}, "", "/components");
  frames[0](0);
  expect(heading.scrollIntoView).not.toHaveBeenCalled();
  dispose();
});

import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMediaGroup, MediaViewer, ProgressiveVideo } from "./index";

const items = [
  { id: "a", src: "/a.webp", alt: "Primeira amostra", dimensions: { width: 320, height: 180 } },
  { id: "b", src: "/b.webp", prefetchSrc: "/b-small.webp", alt: "Segunda amostra", dimensions: { width: 320, height: 180 } },
  { id: "c", src: "/c.webp", alt: "Terceira amostra", dimensions: { width: 320, height: 180 } }
];
const videoOptions = { src: "/a.mp4", poster: "/poster.webp", dimensions: { width: 320, height: 180 }, label: "Amostra de vídeo" };

function deferred() {
  let resolve: () => void = () => {};
  let reject: (error: Error) => void = () => {};
  const promise = new Promise<void>((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
}

const intersections: { callback: IntersectionObserverCallback; target?: Element }[] = [];
let hidden = false;
let preference: MediaQueryList;
let connection: EventTarget & { saveData: boolean };
const hiddenDescriptor = Object.getOwnPropertyDescriptor(document, "hidden");
const connectionDescriptor = Object.getOwnPropertyDescriptor(navigator, "connection");

beforeEach(() => {
  hidden = false;
  preference = Object.assign(new EventTarget(), { matches: false }) as MediaQueryList;
  connection = Object.assign(new EventTarget(), { saveData: false });
  vi.stubGlobal("matchMedia", vi.fn(() => preference));
  Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });
  Object.defineProperty(navigator, "connection", { configurable: true, value: connection });
  vi.stubGlobal("IntersectionObserver", class {
    private readonly observer: (typeof intersections)[number];
    constructor(callback: IntersectionObserverCallback) {
      this.observer = { callback };
      intersections.push(this.observer);
    }
    observe(target: Element) { this.observer.target = target; }
    disconnect() { this.observer.target = undefined; }
  });
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  intersections.length = 0;
  if (hiddenDescriptor) Object.defineProperty(document, "hidden", hiddenDescriptor);
  else Reflect.deleteProperty(document, "hidden");
  if (connectionDescriptor) Object.defineProperty(navigator, "connection", connectionDescriptor);
  else Reflect.deleteProperty(navigator, "connection");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function intersect(...values: boolean[]) {
  act(() => {
    for (const { target, callback } of intersections) {
      if (target) callback(values.map((isIntersecting) => ({ target, isIntersecting })) as IntersectionObserverEntry[], {} as IntersectionObserver);
    }
  });
}

function hide(hiddenNow: boolean) {
  act(() => {
    hidden = hiddenNow;
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

function setReducedMotion(reducedNow: boolean) {
  act(() => {
    Object.assign(preference, { matches: reducedNow });
    preference.dispatchEvent(new Event("change"));
  });
}

const finger = (identifier: number, clientX: number, clientY: number) => ({ identifier, clientX, clientY });

function gesture(target: HTMLElement, dx: number, dy = 0, endId = 1) {
  fireEvent.touchStart(target, { touches: [finger(1, 120, 100)] });
  fireEvent.touchEnd(target, { touches: [], changedTouches: [finger(endId, 120 + dx, 100 + dy)] });
}

describe("viewer de mídia", () => {
  it("respeita o índice controlado, os limites e o foco ao usar teclado", () => {
    const onIndexChange = vi.fn();
    const { rerender } = render(<MediaViewer index={0} items={items} onIndexChange={onIndexChange} />);
    const viewport = screen.getByRole("group", { name: "Mídia atual" });
    const previous = screen.getByRole("button", { name: "Anterior" });
    expect(previous).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent("1 de 3");
    viewport.focus();
    fireEvent.keyDown(viewport, { key: "ArrowRight" });
    expect(onIndexChange).toHaveBeenCalledExactlyOnceWith(1, "keyboard");
    expect(screen.getByRole("img", { name: "Primeira amostra" })).toBeInTheDocument();
    rerender(<MediaViewer index={2} items={items} onIndexChange={onIndexChange} />);
    fireEvent.keyDown(viewport, { key: "ArrowRight" });
    expect(screen.getByRole("button", { name: "Próximo" })).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent("3 de 3");
    expect(viewport).toHaveFocus();
    expect(onIndexChange).toHaveBeenCalledTimes(1);
  });

  it.each([{ dx: -47, calls: 0 }, { dx: -48, calls: 1 }, { dx: -49, calls: 1 }])("aceita limiar horizontal $dx", ({ dx, calls }) => {
    const onIndexChange = vi.fn();
    render(<MediaViewer index={0} items={items} onIndexChange={onIndexChange} />);
    gesture(screen.getByRole("group", { name: "Mídia atual" }), dx);
    expect(onIndexChange).toHaveBeenCalledTimes(calls);
    if (calls) expect(onIndexChange).toHaveBeenCalledWith(1, "swipe");
  });

  it("ignora empate, vertical, outro dedo, pinch e touchcancel", () => {
    const onIndexChange = vi.fn();
    render(<MediaViewer index={0} items={items} onIndexChange={onIndexChange} />);
    const viewport = screen.getByRole("group", { name: "Mídia atual" });
    gesture(viewport, -70, 70);
    gesture(viewport, -50, 80);
    gesture(viewport, -90, 0, 9);
    fireEvent.touchStart(viewport, { touches: [finger(1, 120, 100)] });
    fireEvent.touchStart(viewport, { touches: [finger(1, 120, 100), finger(2, 170, 105)] });
    fireEvent.touchMove(viewport, { touches: [finger(1, 60, 100), finger(2, 200, 105)] });
    fireEvent.touchEnd(viewport, { touches: [], changedTouches: [finger(1, 60, 100)] });
    fireEvent.touchStart(viewport, { touches: [finger(1, 120, 100)] });
    fireEvent.touchCancel(viewport);
    fireEvent.touchEnd(viewport, { touches: [], changedTouches: [finger(1, 60, 100)] });
    expect(onIndexChange).not.toHaveBeenCalled();
  });

  it("invalida o swipe quando um segundo dedo toca e solta fora do viewport", () => {
    const onIndexChange = vi.fn();
    render(<StrictMode><button type="button">Ação vizinha</button><MediaViewer index={0} items={items} onIndexChange={onIndexChange} /></StrictMode>);
    const viewport = screen.getByRole("group", { name: "Mídia atual" });
    const neighbor = screen.getByRole("button", { name: "Ação vizinha" });
    fireEvent.touchStart(viewport, { touches: [finger(1, 120, 100)] });
    expect(fireEvent.touchStart(neighbor, { touches: [finger(1, 120, 100), finger(2, 180, 240)] })).toBe(true);
    expect(fireEvent.touchEnd(neighbor, { touches: [finger(1, 120, 100)], changedTouches: [finger(2, 180, 240)] })).toBe(true);
    fireEvent.touchMove(viewport, { touches: [finger(1, 60, 100)] });
    fireEvent.touchEnd(viewport, { touches: [], changedTouches: [finger(1, 60, 100)] });
    expect(onIndexChange).not.toHaveBeenCalled();

    gesture(viewport, -60);
    expect(onIndexChange).toHaveBeenCalledExactlyOnceWith(1, "swipe");
  });

  it("registra captura passiva só no gesto e remove os listeners após cancelamento e desmontagem", () => {
    const add = vi.spyOn(document, "addEventListener");
    const remove = vi.spyOn(document, "removeEventListener");
    const capture = () => add.mock.calls.filter(([event, , options]) => (
      event.startsWith("touch") && typeof options === "object" && options.capture && options.passive
    ));
    const { unmount } = render(<StrictMode><MediaViewer index={0} items={items} onIndexChange={vi.fn()} /></StrictMode>);
    const viewport = screen.getByRole("group", { name: "Mídia atual" });
    expect(capture()).toHaveLength(0);

    fireEvent.touchStart(viewport, { touches: [finger(1, 120, 100)] });
    const first = capture();
    expect(first.map(([event]) => event)).toEqual(["touchstart", "touchend", "touchcancel"]);
    fireEvent.touchCancel(viewport);
    for (const [event, listener] of first) expect(remove).toHaveBeenCalledWith(event, listener, true);

    fireEvent.touchStart(viewport, { touches: [finger(1, 120, 100)] });
    const second = capture().slice(first.length);
    expect(second).toHaveLength(3);
    unmount();
    for (const [event, listener] of second) expect(remove).toHaveBeenCalledWith(event, listener, true);
  });

  it("suprime clique residual só de swipe reconhecido e preserva tap e teclado", () => {
    const onClick = vi.fn();
    const onIndexChange = vi.fn();
    render(<MediaViewer index={0} items={items} onIndexChange={onIndexChange} renderImage={(props) => (
      <button onClick={onClick} type="button"><img {...props} /></button>
    )} />);
    const preview = screen.getByRole("button", { name: "Primeira amostra" });
    gesture(preview, -48);
    fireEvent.click(preview, { detail: 1, clientX: 72, clientY: 100 });
    expect(onClick).not.toHaveBeenCalled();
    gesture(preview, -48);
    fireEvent.click(preview, { detail: 1, clientX: 120, clientY: 100 });
    expect(onClick).not.toHaveBeenCalled();
    fireEvent.click(preview, { detail: 0 });
    gesture(preview, -3);
    fireEvent.click(preview, { detail: 1, clientX: 117, clientY: 100 });
    fireEvent.keyDown(preview, { key: "ArrowRight" });
    expect(onClick).toHaveBeenCalledTimes(2);
    expect(onIndexChange.mock.calls).toEqual([[1, "swipe"], [1, "swipe"]]);
  });

  it("habilita prefetch da próxima variante uma vez e descarta o retorno da variante cancelada", async () => {
    const downloads: { src: string; complete: () => void; detach: ReturnType<typeof vi.fn> }[] = [];
    vi.stubGlobal("Image", class {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      removeAttribute = vi.fn();
      set src(url: string) {
        const complete = this.onload;
        downloads.push({ src: url, complete: () => complete?.(), detach: this.removeAttribute });
      }
    });
    const onIndexChange = vi.fn();
    const show = (index: number) => <StrictMode><MediaViewer index={index} items={items} onIndexChange={onIndexChange} prefetchNext /></StrictMode>;
    const { rerender } = render(show(0));
    await act(async () => {});
    expect(downloads).toHaveLength(0);
    intersect(true);
    await act(async () => {});
    expect(downloads.map(({ src }) => src)).toEqual(["/b-small.webp"]);
    downloads[0].complete();

    rerender(show(1));
    await act(async () => {});
    expect(downloads.map(({ src }) => src)).toEqual(["/b-small.webp", "/c.webp"]);
    rerender(show(0));
    expect(downloads[1].detach).toHaveBeenCalledWith("src");
    downloads[1].complete();
    rerender(show(1));
    await act(async () => {});
    expect(downloads.map(({ src }) => src)).toEqual(["/b-small.webp", "/c.webp", "/c.webp"]);
  });

  it("só roda com intenção e visibilidade e mantém pausa manual após retorno", async () => {
    vi.useFakeTimers();
    function Rotation() {
      const [index, setIndex] = useState(0);
      return <MediaViewer index={index} items={items} onIndexChange={setIndex} rotation={{ intervalMs: 100 }} />;
    }
    render(<Rotation />);
    const tick = () => act(async () => vi.advanceTimersByTimeAsync(110));
    intersect(true);
    await tick();
    expect(screen.getByRole("status")).toHaveTextContent("1 de 3");
    fireEvent.click(screen.getByRole("button", { name: "Reproduzir rotação" }));
    hide(true);
    await tick();
    expect(screen.getByRole("status")).toHaveTextContent("1 de 3");
    hide(false);
    setReducedMotion(true);
    await tick();
    expect(screen.getByRole("status")).toHaveTextContent("1 de 3");
    setReducedMotion(false);
    await tick();
    expect(screen.getByRole("status")).toHaveTextContent("2 de 3");
    fireEvent.click(screen.getByRole("button", { name: "Pausar rotação" }));
    intersect(false);
    hide(true);
    intersect(true);
    hide(false);
    await tick();
    expect(screen.getByRole("status")).toHaveTextContent("2 de 3");
  });

  it("mantém o prazo da rotação e chama o callback mais recente após render do pai", async () => {
    vi.useFakeTimers();
    const notified = vi.fn();
    const show = (version: number) => (
      <MediaViewer index={0} items={items} onIndexChange={(index, reason) => notified(version, index, reason)} rotation={{ intervalMs: 1000, defaultPlaying: true }} />
    );
    const { rerender } = render(show(1));
    intersect(true);
    await act(async () => vi.advanceTimersByTimeAsync(500));
    rerender(show(2));
    await act(async () => vi.advanceTimersByTimeAsync(500));
    expect(notified).toHaveBeenCalledExactlyOnceWith(2, 1, "rotation");
  });
});

describe("mídia progressiva", () => {
  it("publica poster, dimensões e ação no SSR sem selecionar uma fonte de vídeo", () => {
    const markup = renderToString(<ProgressiveVideo {...videoOptions} />);
    expect(markup).toContain('poster="/poster.webp"');
    expect(markup).toContain('width="320"');
    expect(markup).toContain('height="180"');
    expect(markup).toContain("Reproduzir vídeo");
    expect(markup).not.toMatch(/\s(src=|<source)/);
  });

  it("chama play com áudio no gesto e preserva a ação/foco quando falha", async () => {
    const result = deferred();
    let reachedDocument = false;
    const calls: (string | null | boolean)[][] = [];
    vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function (this: HTMLVideoElement) {
      calls.push([this.getAttribute("src"), this.muted, reachedDocument]);
      return result.promise;
    });
    const { container } = render(<ProgressiveVideo {...videoOptions} />);
    intersect(true);
    const button = screen.getByRole("button", { name: "Reproduzir vídeo" });
    expect(calls).toEqual([]);
    button.focus();
    document.addEventListener("click", () => { reachedDocument = true; }, { once: true });
    fireEvent.click(button);
    expect(reachedDocument).toBe(true);
    expect(calls).toEqual([["/a.mp4", false, false]]);
    await act(async () => result.reject(new Error("Não disponível")));
    expect(container.querySelector("video")).not.toHaveAttribute("src");
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reproduzir vídeo" })).toBe(button);
    expect(button).toHaveFocus();
  });

  it.each(["resolve", "reject"] as const)("retorno antigo (%s) de A não muda nem pausa B no mesmo elemento", async (settleA) => {
    const a = deferred();
    const b = deferred();
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockReturnValueOnce(a.promise).mockReturnValueOnce(b.promise);
    const { container, rerender } = render(<ProgressiveVideo {...videoOptions} />);
    const node = container.querySelector("video");
    fireEvent.click(screen.getByRole("button", { name: "Reproduzir vídeo" }));
    rerender(<ProgressiveVideo {...videoOptions} src="/b.mp4" />);
    expect(container.querySelector("video")).toBe(node);
    fireEvent.click(screen.getByRole("button", { name: "Reproduzir vídeo" }));
    expect(play).toHaveBeenCalledTimes(2);
    const pauses = vi.mocked(HTMLMediaElement.prototype.pause).mock.calls.length;

    await act(async () => settleA === "resolve" ? a.resolve() : a.reject(new Error("Falha A")));
    expect(node).toHaveAttribute("src", "/b.mp4");
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalledTimes(pauses);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await act(async () => b.resolve());
    expect(screen.getByRole("button", { name: "Pausar vídeo" })).toBeInTheDocument();
  });

  it("só reproduz uma prévia silenciosa em StrictMode quando a política permite", async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    connection.saveData = true;
    const { container } = render(<StrictMode><ProgressiveVideo {...videoOptions} preview /></StrictMode>);
    intersect(true);
    await act(async () => {});
    expect(play).not.toHaveBeenCalled();
    expect(container.querySelector("video")).not.toHaveAttribute("src");
    hide(true);
    act(() => { connection.saveData = false; connection.dispatchEvent(new Event("change")); });
    await act(async () => {});
    expect(play).not.toHaveBeenCalled();
    hide(false);
    await act(async () => {});
    expect(play).toHaveBeenCalledTimes(1);
    const video = container.querySelector("video") as HTMLVideoElement;
    expect(video.muted).toBe(true);
    const controls = within(screen.getByRole("region", { name: "Amostra de vídeo" }));
    fireEvent.click(controls.getByRole("button", { name: "Pausar prévia" }));
    intersect(false);
    intersect(true);
    await act(async () => {});
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("aplica o último estado do alvo num lote do IntersectionObserver", async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    const { container } = render(<ProgressiveVideo {...videoOptions} preview />);
    intersect(true, false);
    await act(async () => {});
    expect(play).not.toHaveBeenCalled();
    expect(container.querySelector("video")).not.toHaveAttribute("src");

    intersect(false, true);
    await act(async () => {});
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("retorna o foco à ação quando a pausa automática remove o botão de prévia", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    render(<><button type="button">Ação vizinha</button><ProgressiveVideo {...videoOptions} preview /></>);
    intersect(true);
    await act(async () => {});
    screen.getByRole("button", { name: "Pausar prévia" }).focus();
    hide(true);
    await act(async () => {});
    expect(screen.getByRole("button", { name: "Reproduzir vídeo" })).toHaveFocus();

    hide(false);
    await act(async () => {});
    const neighbor = screen.getByRole("button", { name: "Ação vizinha" });
    neighbor.focus();
    hide(true);
    await act(async () => {});
    expect(neighbor).toHaveFocus();
  });

  it.each(["src", "group"] as const)("preserva o foco lógico ao trocar %s de uma prévia", async (changed) => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    const groups = [createMediaGroup(), createMediaGroup(), createMediaGroup()];
    const show = (version: number) => (
      <><button type="button">Ação vizinha</button><ProgressiveVideo
        {...videoOptions}
        group={groups[changed === "group" ? version : 0]}
        preview
        src={changed === "src" ? `/amostra-${version}.mp4` : videoOptions.src}
      /></>
    );
    const { rerender } = render(show(0));
    intersect(true);
    await act(async () => {});
    const primary = screen.getByRole("button", { name: "Reproduzir com áudio" });
    screen.getByRole("button", { name: "Pausar prévia" }).focus();
    rerender(show(1));
    await act(async () => {});
    expect(primary).toHaveFocus();

    const neighbor = screen.getByRole("button", { name: "Ação vizinha" });
    neighbor.focus();
    rerender(show(2));
    await act(async () => {});
    expect(neighbor).toHaveFocus();
  });

  it("coordena somente inscritos e ignora cleanup de um token anterior", () => {
    const group = createMediaGroup();
    const stopA = vi.fn();
    const stopB = vi.fn();
    const stopOther = vi.fn();
    const first = group.register(stopA);
    const second = group.register(stopB);
    const unrelated = createMediaGroup().register(stopOther);
    unrelated.claim("manual");
    expect(first.claim("preview")).toBe(true);
    expect(second.claim("preview")).toBe(false);
    expect(second.claim("manual")).toBe(true);
    expect(stopA).toHaveBeenCalledTimes(1);
    first.dispose();
    expect(first.claim("manual")).toBe(false);
    expect(group.register(vi.fn()).claim("preview")).toBe(false);
    expect(stopB).not.toHaveBeenCalled();
    expect(stopOther).not.toHaveBeenCalled();
  });
});

import { act, renderHook } from "@testing-library/react";
import { StrictMode, useEffect } from "react";
import { describe, expect, it, vi } from "vitest";
import { useAsyncState } from "../index";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });

  return { promise, resolve, reject };
}

describe("useAsyncState", () => {
  it("executa fluxo async com estados idle, loading e success", async () => {
    const { result } = renderHook(() => useAsyncState<string>());

    expect(result.current.status).toBe("idle");

    await act(async () => {
      await expect(result.current.run(() => Promise.resolve("pronto"))).resolves.toBe(
        "pronto"
      );
    });

    expect(result.current.status).toBe("success");
    expect(result.current.data).toBe("pronto");
    expect(result.current.isSuccess).toBe(true);
  });

  it("registra erro e permite reset", async () => {
    const { result } = renderHook(() => useAsyncState<string>());

    await act(async () => {
      await expect(
        result.current.run(() => Promise.reject(new Error("Falha controlada")))
      ).rejects.toThrow("Falha controlada");
    });

    expect(result.current.status).toBe("error");
    expect(result.current.error).toBeInstanceOf(Error);

    act(() => {
      result.current.reset();
    });

    expect(result.current.status).toBe("idle");
    expect(result.current.error).toBeUndefined();
  });

  it("publica somente a operação do setup atual no StrictMode com auto-start", async () => {
    const first = deferred<string>();
    const second = deferred<string>();
    const start = vi.fn<() => Promise<string>>()
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);
    const { result } = renderHook(() => {
      const state = useAsyncState<string>();
      const { run } = state;

      useEffect(() => {
        void run(start);
      }, [run]);

      return state;
    }, { wrapper: StrictMode });

    expect(start).toHaveBeenCalledTimes(2);

    await act(async () => {
      first.resolve("setup anterior");
    });
    expect(result.current.status).toBe("loading");
    expect(result.current.data).toBeUndefined();

    await act(async () => {
      second.resolve("setup atual");
    });
    expect(result.current.status).toBe("success");
    expect(result.current.data).toBe("setup atual");
  });

  it("invalida a geração limpa mesmo que o segundo setup não inicie uma operação", async () => {
    const first = deferred<string>();
    let started = false;
    const { result } = renderHook(() => {
      const state = useAsyncState("inicial");
      const { run } = state;

      useEffect(() => {
        if (started) return;
        started = true;
        void run(() => first.promise);
      }, [run]);

      return state;
    }, { wrapper: StrictMode });

    await act(async () => {
      first.resolve("setup limpo");
    });
    expect(result.current.data).toBe("inicial");

    const error = new Error("Falha da geração atual");
    await act(async () => {
      await expect(result.current.run(() => Promise.reject(error))).rejects.toBe(error);
    });
    expect(result.current.status).toBe("error");
    expect(result.current.error).toBe(error);
  });

  it("entrega a rejeição antiga ao chamador sem sobrepor a operação mais recente", async () => {
    const older = deferred<string>();
    const newer = deferred<string>();
    const { result } = renderHook(() => useAsyncState<string>());
    let olderRun!: Promise<string>;

    act(() => {
      olderRun = result.current.run(() => older.promise);
      void result.current.run(() => newer.promise);
    });

    await act(async () => {
      older.reject(new Error("Falha obsoleta"));
      await expect(olderRun).rejects.toThrow("Falha obsoleta");
    });
    expect(result.current.status).toBe("loading");
    expect(result.current.error).toBeUndefined();

    await act(async () => {
      newer.resolve("mais recente");
    });
    expect(result.current.data).toBe("mais recente");
  });

  it.each(["reset", "setData"] as const)("%s invalida resultados pendentes", async (action) => {
    const pending = deferred<string>();
    const { result } = renderHook(() => useAsyncState("inicial"));
    let run!: Promise<string>;

    act(() => {
      run = result.current.run(() => pending.promise);
      if (action === "reset") result.current.reset();
      else result.current.setData("manual");
    });

    await act(async () => {
      pending.resolve("obsoleto");
      await expect(run).resolves.toBe("obsoleto");
    });
    expect(result.current.status).toBe(action === "reset" ? "idle" : "success");
    expect(result.current.data).toBe(action === "reset" ? undefined : "manual");
  });

  it("mantém o resultado da promessa para o chamador quando desmontado", async () => {
    const pending = deferred<string>();
    const { result, unmount } = renderHook(() => useAsyncState<string>());
    let run!: Promise<string>;

    act(() => {
      run = result.current.run(() => pending.promise);
    });

    unmount();

    await act(async () => {
      pending.resolve("resultado");
      await expect(run).resolves.toBe("resultado");
    });
    expect(result.current.status).toBe("loading");
    expect(result.current.data).toBeUndefined();
  });
});

import { describe, expect, it } from "vitest";
import { createDocumentAdapter, type DocumentCommand } from "./document-adapter";

const accountA = { accountId: "A", documentId: "sample" };
const accountB = { accountId: "B", documentId: "sample" };
const seeds = [{ ...accountA, title: "Original A", body: "A" }, { ...accountB, title: "Original B", body: "B" }];
const save = (intentId: string, expectedRevision = 1, title = "Intenção A"): DocumentCommand => ({
  ...accountA, intentId, expectedRevision, kind: "save", draft: { title, body: "A" }
});

describe("adapter local de documentos", () => {
  it("só aceita uma escrita concorrente na mesma revisão e não altera outra conta", async () => {
    let release: () => void = () => {};
    const firstAttempt = new Promise<void>((resolve) => { release = resolve; });
    const adapter = createDocumentAdapter(seeds, { beforeApply: (command) => command.intentId === "slow" ? firstAttempt : undefined });
    const slow = adapter.apply(save("slow"));

    const fast = await adapter.apply(save("fast", 1, "Primeiro commit"));
    release();
    const stale = await slow;

    expect(fast).toMatchObject({ status: "applied", receipt: { revision: 2 } });
    expect(stale).toMatchObject({ status: "conflict", code: 409, document: { revision: 2, draft: { title: "Primeiro commit" } } });
    expect(await adapter.read(accountB)).toMatchObject({ revision: 1, draft: { title: "Original B" } });
  });

  it("recupera a tentativa após timeout pós-commit e compara replay antes da revisão esperada", async () => {
    const adapter = createDocumentAdapter(seeds);
    adapter.setNextFault(accountA, "timeout-after-commit");
    const command = save("incerto");

    expect(await adapter.apply(command)).toMatchObject({ status: "uncertain" });
    expect(await adapter.read(accountA)).toMatchObject({ revision: 2 });
    await adapter.apply(save("posterior", 2, "Outra revisão"));

    const receipt = await adapter.readReceipt(command);
    expect(receipt).toMatchObject({ status: "applied", receipt: { revision: 2, intentId: "incerto" } });
    adapter.setNextFault(accountA, "error");
    expect(await adapter.apply(save("incerto"))).toEqual(receipt);
    expect(await adapter.apply(save("incerto", 3))).toMatchObject({ status: "validation-error" });
    expect(await adapter.apply(save("incerto", 1, "Conteúdo diferente"))).toMatchObject({ status: "validation-error" });
    expect(await adapter.read(accountA)).toMatchObject({ revision: 3 });
  });

  it("restaura em outra revisão e publica a revisão conhecida sem reescrever o documento", async () => {
    const adapter = createDocumentAdapter(seeds);
    await adapter.apply(save("editar"));
    const before = await adapter.read(accountA);
    const restore = await adapter.apply({ ...accountA, intentId: "restaurar", expectedRevision: 2, kind: "restore", revision: 1 });
    expect(restore).toMatchObject({ status: "applied", receipt: { revision: 3, document: { draft: { title: "Original A" } } } });
    const publish = await adapter.apply({ ...accountA, intentId: "publicar", expectedRevision: 3, kind: "publish", revision: 3 });
    expect(publish).toMatchObject({ status: "applied", receipt: { kind: "publish", revision: 3 } });
    const after = await adapter.read(accountA);
    expect(after.versions.slice(0, 2)).toEqual(before.versions);
    expect(after.versions.map(({ revision }) => revision)).toEqual([1, 2, 3]);
  });

  it("distingue falha antes de aplicar, validação e recibo ausente", async () => {
    const adapter = createDocumentAdapter(seeds);
    adapter.setNextFault(accountA, "error");
    expect(await adapter.apply(save("falha"))).toMatchObject({ status: "error" });
    expect(await adapter.readReceipt(save("falha"))).toBeNull();
    expect(await adapter.apply(save("sem título", 1, " "))).toMatchObject({ status: "validation-error" });
    expect(await adapter.read(accountA)).toMatchObject({ revision: 1 });
  });
});

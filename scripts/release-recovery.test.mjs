import assert from "node:assert/strict";
import test from "node:test";
import { preflightRelease, publishCheckedPackage } from "./release-recovery.mjs";

const appKit = { name: "uiux-base-app-kit" };
const ui = { name: "uiux-base" };
const absent = { state: "absent" };
const verified = { state: "verified" };

function fixture(appKitResults, uiResults, writeFailures = {}, ledger = new Set()) {
  const events = [];
  const states = new Map([[appKit.name, [...appKitResults]], [ui.name, [...uiResults]]]);
  const publish = (pkg) => {
    events.push(["write", pkg.name]);
    if (writeFailures[pkg.name]) throw new Error(writeFailures[pkg.name]);
  };
  const probe = (pkg) => {
    events.push(["read", pkg.name]);
    const queue = states.get(pkg.name);
    return queue.length > 1 ? queue.shift() : queue[0];
  };
  const options = {
    probe, publish,
    readIntent: (pkg) => ledger.has(pkg.name),
    authorizeWrite: (pkg) => {
      if (ledger.has(pkg.name)) return false;
      ledger.add(pkg.name);
      return true;
    },
    delays: [0, 0, 0],
    wait: async () => {}
  };
  return {
    events,
    writes: () => events.filter(([type]) => type === "write").map(([, name]) => name),
    run: async () => {
      const before = await preflightRelease([appKit, ui], options);
      await publishCheckedPackage(appKit, options, before[0]);
      await publishCheckedPackage(ui, options);
    }
  };
}

test("preflight passa pelos dois e confirma app-kit antes de chamar publish do UI", async () => {
  const current = fixture([absent, verified], [absent, absent, verified]);
  await current.run();
  assert.deepEqual(current.writes(), [appKit.name, ui.name]);
  assert.deepEqual(current.events.slice(0, 2), [["read", appKit.name], ["read", ui.name]]);
  const firstWrite = current.events.findIndex(([type]) => type === "write");
  const secondWrite = current.events.findIndex(([type, name]) => type === "write" && name === ui.name);
  assert.ok(current.events.slice(firstWrite + 1, secondWrite).some(([type, name]) => type === "read" && name === appKit.name));
});

test("retoma com app-kit validado e só publica UI", async () => {
  const current = fixture([verified], [absent, absent, verified]);
  await current.run();
  assert.deepEqual(current.writes(), [ui.name]);
});

test("release inteira já comprovada não publica nada", async () => {
  const current = fixture([verified], [verified]);
  await current.run();
  assert.deepEqual(current.writes(), []);
});

test("UI existente sem app-kit bloqueia antes de gravar qualquer pacote", async () => {
  const current = fixture([absent], [verified]);
  await assert.rejects(current.run(), /uiux-base.*app-kit/);
  assert.deepEqual(current.writes(), []);
});

test("rejeita divergência de UI antes de gravar app-kit que falta", async () => {
  const current = fixture([absent], [{ state: "blocked", reason: "SHA-512 divergente" }]);
  await assert.rejects(current.run(), /SHA-512 divergente/);
  assert.deepEqual(current.writes(), []);
});

for (const failure of ["timeout", "HTTP 409"]) {
  test(`reconcilia ${failure} após o envio por GET, sem repetir publish`, async () => {
    const current = fixture([absent, absent, { state: "pending", reason: "attestations propagando" }, verified], [absent, absent, verified], {
      [appKit.name]: failure
    });
    await current.run();
    assert.deepEqual(current.writes(), [appKit.name, ui.name]);
  });
}

test("esgota readback sem repetir publish nem avançar para UI", async () => {
  const current = fixture([absent], [absent], { [appKit.name]: "timeout" });
  await assert.rejects(current.run(), /uiux-base-app-kit.*readback/);
  assert.deepEqual(current.writes(), [appKit.name]);
});

test("bloqueia indisponibilidade de registry no preflight sem confundir com ausência", async () => {
  const current = fixture([{ state: "pending", reason: "HTTP 429" }], [absent]);
  await assert.rejects(current.run(), /HTTP 429/);
  assert.deepEqual(current.writes(), []);
});

test("novo attempt com zeros de visibilidade reconsulta intenção anterior e não emite outra escrita", async () => {
  const ledger = new Set();
  const first = fixture([absent], [absent], { [appKit.name]: "timeout" }, ledger);
  await assert.rejects(first.run(), /readback/);
  assert.deepEqual(first.writes(), [appKit.name]);
  assert.deepEqual([...ledger], [appKit.name]);

  const rerun = fixture([absent], [absent], {}, ledger);
  await assert.rejects(rerun.run(), /readback da intenção anterior/);
  assert.deepEqual(rerun.writes(), []);

  const recovered = fixture([verified], [absent, absent, verified], {}, ledger);
  await recovered.run();
  assert.deepEqual(recovered.writes(), [ui.name]);
});

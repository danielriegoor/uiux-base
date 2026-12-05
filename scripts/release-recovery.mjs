import assert from "node:assert/strict";
import { setTimeout as pause } from "node:timers/promises";

const supportedStates = new Set(["absent", "verified", "blocked", "pending"]);
const readbackDelays = [0, 1_000, 2_500, 5_000, 10_000, 20_000];

async function classify(pkg, { probe, wait = pause, delays = readbackDelays }, requireProof = false) {
  let last;
  for (const delay of delays) {
    if (delay) await wait(delay);
    last = await probe(pkg);
    assert.ok(supportedStates.has(last?.state), `${pkg.name}: resposta de preflight inválida`);
    if (last.state === "verified" || last.state === "blocked" ||
      (last.state === "absent" && !requireProof)) return last;
  }
  return { state: "blocked", reason: last?.reason ?? "versão não visível no registry" };
}

function ensureUnblocked(pkg, result, step) {
  if (result.state === "blocked") throw new Error(`${pkg.name}: ${step} bloqueado: ${result.reason}`);
}

export async function preflightRelease(packages, options) {
  const { readIntent, report = () => {} } = options;
  assert.deepEqual(packages.map(pkg => pkg.name), ["uiux-base-app-kit", "uiux-base"]);
  const classified = await Promise.all(packages.map(async pkg => {
    const [known, intent] = await Promise.all([classify(pkg, options), readIntent(pkg)]);
    const after = known.state === "absent" && intent
      ? await classify(pkg, options, true)
      : known;
    return { pkg, state: after, attempted: Boolean(intent) };
  }));

  for (const { pkg, state, attempted } of classified) {
    report(pkg.name, "preflight", { ...state, attempted });
    ensureUnblocked(pkg, state, attempted ? "readback da intenção anterior" : "preflight");
  }
  if (classified[0].state.state === "absent" && classified[1].state.state === "verified") {
    throw new Error("uiux-base já existe sem versão comprovada de uiux-base-app-kit");
  }
  return classified.map(item => item.state);
}

export async function publishCheckedPackage(pkg, options, before) {
  const { publish, authorizeWrite, report = () => {} } = options;
  const current = before ?? await classify(pkg, options);
  ensureUnblocked(pkg, current, "preflight");
  if (current.state === "verified") return { action: "skip", proof: current.proof };

  // The original workflow attempt must durably reserve this particular write first.
  const reserved = await authorizeWrite(pkg);
  if (reserved) {
    report(pkg.name, "publish", { state: "absent" });
    try {
      await publish(pkg);
    } catch {
      report(pkg.name, "publish", { state: "pending", reason: "envio sem confirmação, verificando readback" });
    }
  }
  const confirmed = await classify(pkg, options, true);
  report(pkg.name, "readback", confirmed);
  ensureUnblocked(pkg, confirmed, "readback");
  return { action: reserved ? "published" : "skip", proof: confirmed.proof };
}

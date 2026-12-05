import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { appendFile, lstat, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { setTimeout as pause } from "node:timers/promises";
import { promisify } from "node:util";
import { loadReleaseArtifact, sha512 } from "./release-artifact.mjs";
import {
  assertPinnedArchive, createGitHubReader, getApprovedArchive, intentDocument, intentName, isCurrentReceipt,
  readIntent, readReleaseEvent, scopeFromRelease, unpackApprovedArchive
} from "./release-github.mjs";
import { preflightRelease, publishCheckedPackage } from "./release-recovery.mjs";
import { createNpmTrust, createRegistryProbe, registry } from "./release-registry.mjs";

const execute = promisify(execFile);

export function npmPublishArguments(archive) {
  return ["publish", archive, "--access", "public", "--provenance", "--fetch-retries=0",
    "--fetch-timeout=35000", `--registry=${registry}`];
}

async function reportOutputs(path, values) {
  assert.ok(path, "GITHUB_OUTPUT é necessário");
  const lines = Object.entries(values).map(([key, value]) => `${key}=${value}`);
  assert.ok(lines.every(line => !/[\r\n]/.test(line)));
  await appendFile(path, lines.join("\n") + "\n");
}

function report(name, step, state) {
  process.stdout.write(JSON.stringify({ name, step, ...state }) + "\n");
}

async function withApprovedPackages(zipFile, scope, action) {
  assert.ok((await lstat(zipFile)).isFile(), "ZIP aprovado deve ser um arquivo regular");
  const archive = await readFile(zipFile);
  assertPinnedArchive(archive, scope);
  const stage = await mkdtemp(join(tmpdir(), "uiux-release-approved-"));
  try {
    const expanded = join(stage, "approved");
    await unpackApprovedArchive(archive, scope, expanded);
    return await action(await loadReleaseArtifact(expanded, scope), join(stage, "tuf"));
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

async function planPackage(packages, index, scope, options, env) {
  const states = await preflightRelease(packages, options);
  if (index === 1) assert.equal(states[0].state, "verified", "Confirme app-kit antes de reservar a publicação UI");
  const pkg = packages[index];
  if (states[index].state === "verified") {
    await reportOutputs(env.GITHUB_OUTPUT, { reserve: "false" });
    return;
  }

  const name = intentName(pkg, scope);
  const directory = join(env.RUNNER_TEMP, name);
  const path = join(directory, "intent.json");
  await mkdir(directory);
  await writeFile(path, JSON.stringify(intentDocument(pkg, scope), null, 2) + "\n", { flag: "wx" });
  await reportOutputs(env.GITHUB_OUTPUT, { reserve: "true", name, path });
}

async function verifyFreshReceipt(github, pkg, scope, artifactId, digest) {
  for (const delay of [0, 500, 1_500, 3_000]) {
    if (delay) await pause(delay);
    const marker = await readIntent(github, pkg, scope);
    if (marker) return isCurrentReceipt(marker, scope, artifactId, digest);
  }
  throw new Error(`${pkg.name}: a intenção imutável ainda não foi confirmada pelo GitHub`);
}

async function main() {
  const env = process.env;
  const [command, zipFile] = process.argv.slice(2);
  const scope = scopeFromRelease(env, await readReleaseEvent(env.GITHUB_EVENT_PATH));
  const rootManifest = JSON.parse(await readFile("package.json", "utf8"));
  assert.equal(scope.tag, `v${rootManifest.version}`);
  const github = createGitHubReader(env.GH_TOKEN);
  if (command === "resolve") {
    const archive = await getApprovedArchive(github, scope);
    await writeFile(zipFile, archive, { flag: "wx" });
    await withApprovedPackages(zipFile, scope, () => {});
    return;
  }
  assert.ok(["plan-app-kit", "plan-ui", "write-app-kit", "write-ui"].includes(command), "Etapa de publicação inválida");
  const index = command.endsWith("-ui") ? 1 : 0;
  await withApprovedPackages(zipFile, scope, async (packages, tufCache) => {
    const trust = await createNpmTrust(scope, tufCache);
    const options = {
      probe: createRegistryProbe({ scope, trust }),
      readIntent: pkg => readIntent(github, pkg, scope),
      report
    };
    if (command.startsWith("plan-")) {
      await planPackage(packages, index, scope, options, env);
      return;
    }
    if (index === 1) {
      const appKit = await options.probe(packages[0]);
      assert.equal(appKit.state, "verified", "App-kit perdeu a confirmação antes da publicação UI");
    }
    assert.ok(env.ACTIONS_ID_TOKEN_REQUEST_URL && env.ACTIONS_ID_TOKEN_REQUEST_TOKEN, "OIDC do GitHub Actions indisponível");
    assert.ok(!env.NPM_TOKEN && !env.NODE_AUTH_TOKEN, "Publicação requer apenas OIDC");
    const outcome = await publishCheckedPackage(packages[index], {
      ...options,
      async authorizeWrite(pkg) {
        const reserved = await verifyFreshReceipt(github, pkg, scope, env.RELEASE_INTENT_ID, env.RELEASE_INTENT_DIGEST);
        if (reserved) assert.equal(sha512(await readFile(pkg.archive)), pkg.sha512, "Tarball local diverge antes do publish");
        return reserved;
      },
      async publish(pkg) {
        const { stdout } = await execute(process.execPath, [
          env.RELEASE_NPM_CLI, ...npmPublishArguments(pkg.archive)
        ], { timeout: 90_000, maxBuffer: 4 * 1024 * 1024 });
        process.stdout.write(stdout);
      }
    });
    process.stdout.write(JSON.stringify(outcome) + "\n");
  });
}

if (import.meta.main) await main();

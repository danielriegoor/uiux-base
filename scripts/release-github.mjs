import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { URL } from "node:url";
import { promisify } from "node:util";
import { assertReleaseScope, ciWorkflow, publishWorkflow, releasePackages, repository } from "./release-artifact.mjs";

const execute = promisify(execFile);
const apiBase = `https://api.github.com/repos/${repository}`;
const stableId = /^[1-9]\d*$/;
const approvalPattern = /<!-- uiux-release-artifact run=([1-9]\d*) attempt=([1-9]\d*) artifact=([1-9]\d*) sha256=([0-9a-f]{64}) -->/g;

export function scopeFromRelease(env, event) {
  assert.equal(env.GITHUB_EVENT_NAME, "release");
  assert.equal(event.action, "published");
  assert.equal(event.repository?.full_name, repository);
  assert.equal(String(event.repository?.id), env.GITHUB_REPOSITORY_ID);
  assert.equal(String(event.repository?.owner?.id), env.GITHUB_REPOSITORY_OWNER_ID);
  assert.equal(event.release?.draft, false);
  assert.equal(event.release?.prerelease, false);
  const tag = event.release.tag_name;
  assert.equal(env.GITHUB_REF, `refs/tags/${tag}`);
  assert.equal(env.GITHUB_REF_NAME, tag);
  assert.equal(env.GITHUB_WORKFLOW_SHA, env.GITHUB_SHA, "Workflow executado de commit diferente da tag");
  assert.equal(env.GITHUB_WORKFLOW_REF, `${repository}/${publishWorkflow}@${env.GITHUB_REF}`);
  assert.match(env.GITHUB_RUN_ID ?? "", stableId);
  assert.match(env.GITHUB_RUN_ATTEMPT ?? "", stableId);
  const approvals = [...(event.release.body ?? "").matchAll(approvalPattern)];
  assert.equal(approvals.length, 1, "A Release exige um único pin do artefato aprovado pelo CI");
  const [, ciRunId, ciAttempt, artifactId, artifactDigest] = approvals[0];
  const scope = {
    project: env.GITHUB_REPOSITORY,
    repositoryId: env.GITHUB_REPOSITORY_ID,
    ownerId: env.GITHUB_REPOSITORY_OWNER_ID,
    commit: env.GITHUB_SHA,
    tag, ciRunId, ciAttempt, artifactId, artifactDigest,
    publishRunId: env.GITHUB_RUN_ID,
    publishAttempt: env.GITHUB_RUN_ATTEMPT
  };
  assertReleaseScope(scope);
  return scope;
}

export function assertApprovedCi(workflow, run, artifact, scope) {
  assert.equal(workflow.path, ciWorkflow);
  assert.equal(String(run.id), scope.ciRunId);
  assert.equal(String(run.run_attempt), scope.ciAttempt);
  assert.equal(run.path, ciWorkflow);
  assert.equal(run.workflow_id, workflow.id);
  assert.equal(run.event, "push");
  assert.equal(run.head_branch, "main");
  assert.equal(run.head_sha, scope.commit);
  assert.equal(String(run.head_repository?.id), scope.repositoryId);
  assert.equal(run.head_repository?.full_name, repository);
  assert.equal(String(run.repository?.id), scope.repositoryId);
  assert.equal(run.status, "completed");
  assert.equal(run.conclusion, "success");
  assert.equal(String(artifact.id), scope.artifactId);
  assert.equal(artifact.name, `npm-release-${scope.commit}-${scope.ciAttempt}`);
  assert.equal(artifact.digest, `sha256:${scope.artifactDigest}`);
  assertArtifactRun(artifact, scope, scope.ciRunId, "main");
}

function assertArtifactRun(artifact, scope, runId, branch) {
  assert.equal(artifact.expired, false);
  assert.ok(Date.parse(artifact.expires_at) > Date.now(), "Artefato expirado");
  assert.ok(Number.isSafeInteger(artifact.size_in_bytes) && artifact.size_in_bytes > 0);
  assert.match(artifact.digest ?? "", /^sha256:[0-9a-f]{64}$/);
  assert.equal(String(artifact.workflow_run?.id), runId);
  assert.equal(String(artifact.workflow_run?.repository_id), scope.repositoryId);
  assert.equal(String(artifact.workflow_run?.head_repository_id), scope.repositoryId);
  assert.equal(artifact.workflow_run?.head_branch, branch);
  assert.equal(artifact.workflow_run?.head_sha, scope.commit);
}

export function createGitHubReader(token, request = globalThis.fetch) {
  assert.ok(token, "GITHUB_TOKEN com actions:read é necessário");
  const headers = {
    accept: "application/vnd.github+json",
    "x-github-api-version": "2022-11-28",
    "cache-control": "no-cache",
    authorization: `Bearer ${token}`
  };
  const signal = () => globalThis.AbortSignal.timeout(20_000);
  async function read(path) {
    const response = await request(apiBase + path, { headers, redirect: "error", signal: signal() });
    assert.equal(response.status, 200, `GitHub GET ${path}: HTTP ${response.status}`);
    return response.json();
  }
  async function download(artifact) {
    const url = `${apiBase}/actions/artifacts/${artifact.id}/zip`;
    const redirect = await request(url, { headers, redirect: "manual", signal: signal() });
    assert.equal(redirect.status, 302, "GitHub não forneceu localização do artefato");
    const target = new URL(redirect.headers.get("location"));
    assert.equal(target.protocol, "https:");
    assert.equal(target.username + target.password, "");
    const response = await request(target, { redirect: "error", signal: signal() });
    assert.equal(response.status, 200, "Download do artefato indisponível");
    const body = Buffer.from(await response.arrayBuffer());
    assert.equal(body.length, artifact.size_in_bytes, "Tamanho do ZIP GitHub diverge");
    assert.equal(`sha256:${createHash("sha256").update(body).digest("hex")}`, artifact.digest, "Digest do ZIP GitHub diverge");
    return body;
  }
  return { read, download };
}

export function assertZipNames(output, names) {
  assert.deepEqual(output.trimEnd().split(/\r?\n/).sort(), [...names].sort(), "Arquivos inesperados no artefato GitHub");
}

export function assertPinnedArchive(bytes, scope) {
  assert.equal(createHash("sha256").update(bytes).digest("hex"), scope.artifactDigest,
    "ZIP local diverge do artefato aprovado pela Release");
}

async function inspectZip(bytes, names, callback, unzipExecutable = "unzip") {
  const directory = await mkdtemp(join(tmpdir(), "uiux-release-zip-"));
  try {
    const zip = join(directory, "artifact.zip");
    await writeFile(zip, bytes);
    const { stdout } = await execute(unzipExecutable, ["-Z1", zip], { maxBuffer: 65_536 });
    assertZipNames(stdout, names);
    return await callback(async (name, limit) => {
      assert.ok(names.includes(name));
      const { stdout } = await execute(unzipExecutable, ["-p", zip, name], { encoding: "buffer", maxBuffer: limit });
      return stdout;
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

export async function unpackApprovedArchive(bytes, scope, directory, unzip) {
  const version = assertReleaseScope(scope);
  const filenames = releasePackages.map(pkg => `${pkg.name}-${version}.tgz`);
  const header = "release-manifest.json";
  await inspectZip(bytes, [header, ...filenames], async (readEntry) => {
    const metadata = await readEntry(header, 65_536);
    const { packages } = JSON.parse(metadata.toString("utf8"));
    assert.deepEqual(packages?.map(pkg => pkg.file), filenames);
    await mkdir(directory);
    for (const item of packages) {
      assert.ok(Number.isSafeInteger(item.bytes) && item.bytes > 0 && item.bytes < bytes.length);
      const archive = await readEntry(item.file, item.bytes + 1);
      assert.equal(archive.length, item.bytes);
      await writeFile(join(directory, item.file), archive, { flag: "wx" });
    }
    await writeFile(join(directory, header), metadata, { flag: "wx" });
  }, unzip);
}

export async function getApprovedArchive(reader, scope) {
  const [workflow, run, artifact] = await Promise.all([
    reader.read("/actions/workflows/ci.yml"),
    reader.read(`/actions/runs/${scope.ciRunId}/attempts/${scope.ciAttempt}`),
    reader.read(`/actions/artifacts/${scope.artifactId}`)
  ]);
  assertApprovedCi(workflow, run, artifact, scope);
  return reader.download(artifact);
}

export function intentName(pkg, scope) {
  return `npm-intent-${scope.commit}-${pkg.name}`;
}

export function intentDocument(pkg, scope, attempt = scope.publishAttempt) {
  return {
    schemaVersion: 1,
    repository,
    repositoryId: scope.repositoryId,
    commit: scope.commit,
    tag: scope.tag,
    workflow: publishWorkflow,
    releaseRunId: scope.publishRunId,
    releaseAttempt: attempt,
    approvedArtifactId: scope.artifactId,
    approvedArtifactDigest: scope.artifactDigest,
    package: { name: pkg.name, version: pkg.version, sha512: pkg.sha512 }
  };
}

export async function readIntent(reader, pkg, scope, unzip) {
  const name = intentName(pkg, scope);
  const matches = await reader.read(`/actions/runs/${scope.publishRunId}/artifacts?name=${encodeURIComponent(name)}&per_page=100`);
  assert.equal(matches.total_count, matches.artifacts?.length, "Lista incompleta de intenções");
  if (matches.total_count === 0) return null;
  assert.equal(matches.total_count, 1, "Intenção duplicada no run original");
  const [artifact] = matches.artifacts;
  assert.equal(artifact.name, name);
  assertArtifactRun(artifact, scope, scope.publishRunId, scope.tag);
  const bytes = await reader.download(artifact);
  const intent = await inspectZip(bytes, ["intent.json"], async (readEntry) =>
    JSON.parse((await readEntry("intent.json", 65_536)).toString("utf8")), unzip);
  assert.match(intent.releaseAttempt ?? "", stableId);
  assert.ok(BigInt(intent.releaseAttempt) <= BigInt(scope.publishAttempt));
  assert.deepEqual(intent, intentDocument(pkg, scope, intent.releaseAttempt), "Intenção anterior diverge da operação aprovada");
  return { id: String(artifact.id), digest: artifact.digest, attempt: intent.releaseAttempt };
}

export function isCurrentReceipt(intent, scope, artifactId, digest) {
  if (!intent || !artifactId || !digest) return false;
  assert.equal(intent.id, artifactId);
  assert.equal(intent.digest, `sha256:${digest}`);
  assert.equal(intent.attempt, scope.publishAttempt);
  return true;
}

export async function readReleaseEvent(path) {
  return JSON.parse(await readFile(path, "utf8"));
}

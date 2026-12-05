import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import test from "node:test";
import { ciWorkflow, publishWorkflow, repository } from "./release-artifact.mjs";
import {
  assertApprovedCi, assertPinnedArchive, assertZipNames, createGitHubReader, isCurrentReceipt, scopeFromRelease
} from "./release-github.mjs";
import { npmPublishArguments } from "./release-publish.mjs";

const sha = "a".repeat(40);
const digest = "b".repeat(64);
const scope = {
  project: repository, repositoryId: "123", ownerId: "456", commit: sha, tag: "v0.3.0",
  ciRunId: "100", ciAttempt: "1", artifactId: "200", artifactDigest: digest,
  publishRunId: "300", publishAttempt: "2"
};

function context() {
  return {
    env: {
      GITHUB_EVENT_NAME: "release", GITHUB_REPOSITORY: repository,
      GITHUB_REPOSITORY_ID: "123", GITHUB_REPOSITORY_OWNER_ID: "456",
      GITHUB_REF: "refs/tags/v0.3.0", GITHUB_REF_NAME: "v0.3.0", GITHUB_SHA: sha,
      GITHUB_WORKFLOW_SHA: sha, GITHUB_WORKFLOW_REF: `${repository}/${publishWorkflow}@refs/tags/v0.3.0`,
      GITHUB_RUN_ID: "300", GITHUB_RUN_ATTEMPT: "2"
    },
    event: {
      action: "published", repository: { full_name: repository, id: 123, owner: { id: 456 } },
      release: {
        draft: false, prerelease: false, tag_name: "v0.3.0",
        body: `Notas da release\n\n<!-- uiux-release-artifact run=100 attempt=1 artifact=200 sha256=${digest} -->`
      }
    }
  };
}

test("resolve pin único do evento original para versão, workflow e SHA congelados", () => {
  const { env, event } = context();
  assert.deepEqual(scopeFromRelease(env, event), scope);
  assert.throws(() => scopeFromRelease({ ...env, GITHUB_WORKFLOW_SHA: "f".repeat(40) }, event), /commit diferente/);
  assert.throws(() => scopeFromRelease(env, { ...event, release: { ...event.release, body: "sem pin" } }), /único pin/);
  assert.throws(() => scopeFromRelease(env, { ...event, release: { ...event.release, body: event.release.body.repeat(2) } }), /único pin/);
});

function approvalFixture() {
  return {
    workflow: { id: 99, path: ciWorkflow },
    run: {
      id: 100, run_attempt: 1, workflow_id: 99, path: ciWorkflow, event: "push", head_branch: "main",
      head_sha: sha, head_repository: { id: 123, full_name: repository }, repository: { id: 123 },
      status: "completed", conclusion: "success"
    },
    artifact: {
      id: 200, name: `npm-release-${sha}-1`, digest: `sha256:${digest}`,
      expired: false, expires_at: "2099-01-01T00:00:00Z", size_in_bytes: 100,
      workflow_run: { id: 100, repository_id: 123, head_repository_id: 123, head_branch: "main", head_sha: sha }
    }
  };
}

test("aprova só artifact de tentativa success do workflow CI oficial na main", () => {
  const { workflow, run, artifact } = approvalFixture();
  assert.doesNotThrow(() => assertApprovedCi(workflow, run, artifact, scope));
  for (const distinct of [
    { conclusion: "failure" }, { event: "pull_request" }, { head_branch: "feature" },
    { head_sha: "d".repeat(40) }, { head_repository: { id: 124 } }, { workflow_id: 98 },
    { run_attempt: 2 }
  ]) {
    assert.throws(() => assertApprovedCi(workflow, { ...run, ...distinct }, artifact, scope));
  }
  for (const distinct of [
    { id: 201 }, { expired: true }, { expires_at: "2000-01-01T00:00:00Z" },
    { digest: "sha256:" + "d".repeat(64) }, { size_in_bytes: 0 },
    { workflow_run: { ...artifact.workflow_run, head_repository_id: 124 } },
    { workflow_run: { ...artifact.workflow_run, head_sha: "d".repeat(40) } }
  ]) {
    assert.throws(() => assertApprovedCi(workflow, run, { ...artifact, ...distinct }, scope));
  }
});

test("lista do arquivo exige nomes exatos sem entradas duplicadas ou traversal", () => {
  const names = ["release-manifest.json", "a.tgz", "b.tgz"];
  assert.doesNotThrow(() => assertZipNames(names.join("\n") + "\n", names));
  assert.throws(() => assertZipNames("release-manifest.json\na.tgz\n../b.tgz\n", names), /Arquivos inesperados/);
  assert.throws(() => assertZipNames("release-manifest.json\na.tgz\na.tgz\n", names), /Arquivos inesperados/);
});

test("trocar tarball e manifesto juntos não altera a autorização presa ao ZIP", () => {
  const original = Buffer.from('{"manifest":"gitHead=M,digest A","tarball":"A"}');
  const replacement = Buffer.from('{"manifest":"gitHead=M,digest B","tarball":"B"}');
  const pinned = { artifactDigest: createHash("sha256").update(original).digest("hex") };
  assert.doesNotThrow(() => assertPinnedArchive(original, pinned));
  assert.throws(() => assertPinnedArchive(replacement, pinned), /ZIP local diverge/);
});

test("download confere digest e tamanho sem encaminhar token para o host do ZIP", async () => {
  const content = Buffer.from("approved zip");
  const verified = "sha256:" + createHash("sha256").update(content).digest("hex");
  const request = async (url, options) => {
    if (typeof url === "string") {
      assert.equal(url, `https://api.github.com/repos/${repository}/actions/artifacts/200/zip`);
      assert.equal(options.headers.authorization, "Bearer fixture-token");
      return new globalThis.Response(null, { status: 302, headers: { location: "https://artifacts.invalid/file" } });
    }
    assert.equal(url.href, "https://artifacts.invalid/file");
    assert.equal(options.headers, undefined);
    return new globalThis.Response(content);
  };
  const client = createGitHubReader("fixture-token", request);
  const item = { id: 200, digest: verified, size_in_bytes: content.length };
  assert.deepEqual(await client.download(item), content);
  await assert.rejects(client.download({ ...item, size_in_bytes: 1 }), /Tamanho/);
  await assert.rejects(client.download({ ...item, digest: "sha256:" + digest }), /Digest/);
});

test("só reconhece a reserva desta tentativa comprovada pelo step de upload", () => {
  const receipt = { id: "201", digest: "sha256:" + digest, attempt: "2" };
  assert.equal(isCurrentReceipt(receipt, scope, "201", digest), true);
  assert.equal(isCurrentReceipt(receipt, scope, undefined, undefined), false);
  assert.throws(() => isCurrentReceipt({ ...receipt, attempt: "1" }, scope, "201", digest));
  assert.throws(() => isCurrentReceipt(receipt, scope, "202", digest));
  assert.throws(() => isCurrentReceipt(receipt, scope, "201", "f".repeat(64)));
});

test("argumentos de publicação pinam registry, arquivo e provenance sem retry ou bypass de lifecycle", () => {
  assert.deepEqual(npmPublishArguments("/approved/uiux-base-0.3.0.tgz"), [
    "publish", "/approved/uiux-base-0.3.0.tgz", "--access", "public", "--provenance",
    "--fetch-retries=0", "--fetch-timeout=35000", "--registry=https://registry.npmjs.org"
  ]);
});

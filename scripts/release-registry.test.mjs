import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import test from "node:test";
import { repository, sourceUrl, publishWorkflow, sha512, sri } from "./release-artifact.mjs";
import { buildType, createRegistryProbe, provenanceType, publicationType, registry } from "./release-registry.mjs";

const bytes = Buffer.from("approved archive");
const pkg = {
  name: "uiux-base-app-kit", directory: "packages/app-kit", version: "0.3.0", file: "uiux-base-app-kit-0.3.0.tgz",
  bytes: bytes.length, sha512: sha512(bytes)
};
const scope = {
  commit: "a".repeat(40), tag: "v0.3.0", publishRunId: "105", publishAttempt: "2",
  repositoryId: "345", ownerId: "678"
};
function bundle(type, predicate, pkg, subjectName) {
  const statement = {
    _type: type === provenanceType ? "https://in-toto.io/Statement/v1" : "https://in-toto.io/Statement/v0.1",
    predicateType: type, subject: [{ name: subjectName, digest: { sha512: pkg.sha512 } }], predicate
  };
  return { predicateType: type, bundle: { dsseEnvelope: {
    payloadType: "application/vnd.in-toto+json", payload: Buffer.from(JSON.stringify(statement)).toString("base64")
  } } };
}

function fixture(target = pkg) {
  const pkg = target;
  const packageId = `${pkg.name}@${pkg.version}`;
  const attestationUrl = `${registry}/-/npm/v1/attestations/${packageId}`;
  const tarballUrl = `${registry}/${pkg.name}/-/${pkg.file}`;
  const ref = `refs/tags/${scope.tag}`;
  const build = {
    buildDefinition: {
      buildType,
      externalParameters: { workflow: { repository: sourceUrl, path: publishWorkflow, ref } },
      internalParameters: { github: { event_name: "release", repository_id: scope.repositoryId, repository_owner_id: scope.ownerId } },
      resolvedDependencies: [{ uri: `git+${sourceUrl}@${ref}`, digest: { gitCommit: scope.commit } }]
    },
    runDetails: {
      builder: { id: "https://github.com/actions/runner/github-hosted" },
      metadata: { invocationId: `${sourceUrl}/actions/runs/${scope.publishRunId}/attempts/1` }
    }
  };
  const metadata = { name: pkg.name, version: pkg.version, gitHead: scope.commit,
    repository: { url: `git+${sourceUrl}.git`, directory: pkg.directory },
    dist: { integrity: sri(pkg.sha512), tarball: tarballUrl, attestations: { url: attestationUrl } }
  };
  if (pkg.name === "uiux-base") metadata.dependencies = { "uiux-base-app-kit": pkg.version };
  const packument = globalThis.structuredClone(metadata);
  const published = { name: pkg.name, version: pkg.version, registry };
  const calls = [];
  const result = {
    status: 200, includeVersion: true, tarballBytes: bytes, attestationStatus: 200, metadata, build, published,
    packument, subjectName: `pkg:npm/${packageId}`, invalidSignature: null
  };
  const probe = createRegistryProbe({
    scope,
    trust: {
      verifyBuild: (_bundle, invocation) => {
        calls.push(["verify-build", invocation]);
        if (result.invalidSignature === "build") throw new Error("Assinatura Sigstore recusada");
      },
      verifyPublication: () => {
        calls.push(["verify-publication"]);
        if (result.invalidSignature === "publish") throw new Error("Assinatura npm recusada");
      }
    },
    request: async (url, options) => {
      assert.equal(options.redirect, "error");
      calls.push(["read", url]);
      if (url === `${registry}/${pkg.name}`) {
        return globalThis.Response.json({ name: pkg.name, versions: result.includeVersion ? { [pkg.version]: packument } : {} });
      }
      if (url === `${registry}/${pkg.name}/${pkg.version}`) return globalThis.Response.json(metadata, { status: result.status });
      if (url === tarballUrl) return new globalThis.Response(result.tarballBytes);
      if (url === attestationUrl) {
        return globalThis.Response.json({
          attestations: [bundle(provenanceType, build, pkg, result.subjectName), bundle(publicationType, published, pkg, result.subjectName)]
        }, { status: result.attestationStatus });
      }
      throw new Error("URL não prevista");
    }
  });
  return { result, calls, probe: () => probe(pkg) };
}

test("só declara absent se a versão dá 404 e o packument conhecido não a contém", async () => {
  const state = fixture();
  state.result.status = 404;
  assert.equal((await state.probe()).state, "pending");
  state.result.includeVersion = false;
  assert.equal((await state.probe()).state, "absent");
});

test("rate limit e attestation em propagação não parecem ausência", async () => {
  const state = fixture();
  state.result.status = 429;
  assert.equal((await state.probe()).state, "pending");
  state.result.status = 200;
  state.result.attestationStatus = 404;
  assert.equal((await state.probe()).state, "pending");
});

test("pula versão só após comparar bytes e verificar as duas attestations", async () => {
  const { calls, probe } = fixture();
  assert.deepEqual(await probe(), {
    state: "verified",
    proof: { gitHead: scope.commit, sha512: pkg.sha512, invocation: `${sourceUrl}/actions/runs/105/attempts/1` }
  });
  assert.deepEqual(calls.filter(([type]) => type.startsWith("verify")).sort(), [
    ["verify-build", `${sourceUrl}/actions/runs/105/attempts/1`],
    ["verify-publication"]
  ]);
});

for (const [label, change] of [
  ["bytes", (s) => { s.tarballBytes = Buffer.from("different archive"); }],
  ["dist.integrity", (s) => { s.metadata.dist.integrity = sri("e".repeat(128)); }],
  ["gitHead", (s) => { s.metadata.gitHead = "b".repeat(40); }],
  ["commit assinado", (s) => { s.build.buildDefinition.resolvedDependencies[0].digest.gitCommit = "c".repeat(40); }],
  ["origem do source", (s) => { s.build.buildDefinition.resolvedDependencies[0].uri += "-wrong"; }],
  ["repo", (s) => { s.build.buildDefinition.externalParameters.workflow.repository = `https://github.com/other/${repository}`; }],
  ["workflow", (s) => { s.build.buildDefinition.externalParameters.workflow.path = ".github/workflows/other.yml"; }],
  ["tag", (s) => { s.build.buildDefinition.externalParameters.workflow.ref = "refs/tags/v0.3.1"; }],
  ["run diferente", (s) => { s.build.runDetails.metadata.invocationId = `${sourceUrl}/actions/runs/106/attempts/1`; }],
  ["attempt futuro", (s) => { s.build.runDetails.metadata.invocationId = `${sourceUrl}/actions/runs/105/attempts/3`; }],
  ["publisher registry", (s) => { s.published.registry = "https://different.invalid"; }],
  ["origem dos bytes", (s) => { s.metadata.dist.tarball = "https://different.invalid/"; }],
  ["PURL", (s) => { s.subjectName = "pkg:npm/uiux-base@0.3.0"; }],
  ["assinatura Sigstore", (s) => { s.invalidSignature = "build"; }],
  ["assinatura npm", (s) => { s.invalidSignature = "publish"; }]
]) {
  test(`bloqueia ${label} divergente mesmo com dois envelopes`, async () => {
    const state = fixture();
    change(state.result);
    assert.equal((await state.probe()).state, "blocked");
  });
}

test("metadados do UI preservam a dependência exata de app-kit nos dois documentos do registry", async () => {
  const ui = { ...pkg, name: "uiux-base", directory: "packages/ui", file: "uiux-base-0.3.0.tgz" };
  const state = fixture(ui);
  assert.equal((await state.probe()).state, "verified");
  state.result.packument.dependencies["uiux-base-app-kit"] = "0.2.0";
  assert.match((await state.probe()).reason, /app-kit do packument/);
  state.result.packument.dependencies["uiux-base-app-kit"] = ui.version;
  state.result.metadata.dependencies["uiux-base-app-kit"] = "^0.3.0";
  assert.match((await state.probe()).reason, /app-kit da versão/);
});

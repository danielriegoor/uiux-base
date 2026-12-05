import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { createVerifier } from "sigstore";
import { initTUF } from "@sigstore/tuf";
import { publishWorkflow, sha512, sourceUrl, sri } from "./release-artifact.mjs";

export const registry = "https://registry.npmjs.org";
export const buildType = "https://slsa-framework.github.io/github-actions-buildtypes/workflow/v1";
export const provenanceType = "https://slsa.dev/provenance/v1";
export const publicationType = "https://github.com/npm/attestation/tree/main/specs/publish/v0.1";
const workflowIssuer = "https://token.actions.githubusercontent.com";
const oidRoot = "1.3.6.1.4.1.57264.1";

class PendingEvidence extends Error {}

function assertCertificateClaim(signer, suffix, expected) {
  const data = Buffer.from(expected, "utf8");
  assert.ok(data.length < 128);
  const der = Buffer.concat([Buffer.from([12, data.length]), data]);
  const oid = signer.identity?.oids?.find(entry => entry.oid?.id.join(".") === `${oidRoot}.${suffix}`);
  assert.ok(oid && der.equals(oid.value), `Certificado Fulcio: claim ${suffix} divergente`);
}

export async function createNpmTrust(scope, cachePath) {
  const tuf = await initTUF({ cachePath, forceCache: false, retry: 1, timeout: 10_000 });
  const { keys } = JSON.parse(await tuf.getTarget("registry.npmjs.org/keys.json"));
  const publicationKeys = keys.filter(key => key.keyUsage === "npm:attestations");
  assert.ok(publicationKeys.length, "TUF não retornou chaves npm de attestations");
  const signerUri = `${sourceUrl}/${publishWorkflow}@refs/tags/${scope.tag}`;
  const options = { tufCachePath: cachePath, tufForceCache: false, retry: 1, timeout: 10_000 };

  const build = await createVerifier({
    ...options,
    certificateIssuer: workflowIssuer,
    certificateIdentityURI: `^${RegExp.escape(signerUri)}$`
  });
  const publication = await createVerifier({
    ...options,
    keySelector(hint) {
      const key = publicationKeys.find(item => item.keyId === hint);
      return key ? `-----BEGIN PUBLIC KEY-----\n${key.publicKey.rawBytes}\n-----END PUBLIC KEY-----` : undefined;
    }
  });

  return {
    verifyBuild(bundle, invocation) {
      const signer = build.verify(bundle);
      assertCertificateClaim(signer, "10", scope.commit);
      assertCertificateClaim(signer, "13", scope.commit);
      assertCertificateClaim(signer, "19", scope.commit);
      assertCertificateClaim(signer, "20", "release");
      assertCertificateClaim(signer, "21", invocation);
    },
    verifyPublication(bundle) {
      const hint = bundle.verificationMaterial?.publicKey?.hint;
      const key = publicationKeys.find(item => item.keyId === hint);
      assert.ok(key, "Attestation npm usa chave ausente na política TUF");
      const entries = bundle.verificationMaterial?.tlogEntries;
      assert.ok(entries?.length && entries.every(item => item.inclusionPromise?.signedEntryTimestamp),
        "Attestation npm precisa de horário autenticado do log");
      publication.verify(bundle);
      const { start, end } = key.publicKey.validFor;
      for (const entry of entries) {
        assert.match(entry.integratedTime, /^\d+$/);
        const timestamp = Number(entry.integratedTime) * 1000;
        assert.ok(timestamp >= Date.parse(start) && (!end || timestamp < Date.parse(end)),
          "Attestation npm assinada fora da validade da chave TUF");
      }
    }
  };
}

function readStatement(entry, type, pkg) {
  const envelope = entry.bundle?.dsseEnvelope;
  assert.equal(envelope?.payloadType, "application/vnd.in-toto+json");
  const statement = JSON.parse(Buffer.from(envelope.payload, "base64").toString("utf8"));
  assert.equal(statement._type, type === provenanceType ? "https://in-toto.io/Statement/v1" : "https://in-toto.io/Statement/v0.1");
  assert.equal(statement.predicateType, type);
  assert.deepEqual(statement.subject, [{
    name: `pkg:npm/${pkg.name}@${pkg.version}`,
    digest: { sha512: pkg.sha512 }
  }], "PURL ou SHA-512 divergente na attestation");
  return statement.predicate;
}

function verifyAttestations({ attestations }, pkg, scope, trust) {
  assert.ok(Array.isArray(attestations), "Resposta de attestations inválida");
  const builds = attestations.filter(item => item.predicateType === provenanceType);
  const publications = attestations.filter(item => item.predicateType === publicationType);
  if (!builds.length || !publications.length) throw new PendingEvidence("attestations ainda não propagadas");
  assert.equal(builds.length, 1);
  assert.equal(publications.length, 1);

  const { buildDefinition, runDetails } = readStatement(builds[0], provenanceType, pkg);
  const ref = `refs/tags/${scope.tag}`;
  assert.equal(buildDefinition.buildType, buildType);
  assert.deepEqual(buildDefinition.externalParameters?.workflow, {
    repository: sourceUrl, path: publishWorkflow, ref
  }, "Workflow, repositório ou ref não autorizados");
  assert.ok(buildDefinition.resolvedDependencies?.some(source =>
    source.uri === `git+${sourceUrl}@${ref}` && source.digest?.gitCommit === scope.commit
  ), "Commit assinado da Release diverge do candidato");
  const source = buildDefinition.internalParameters?.github;
  assert.equal(source?.event_name, "release");
  assert.equal(source?.repository_id, scope.repositoryId);
  assert.equal(source?.repository_owner_id, scope.ownerId);
  assert.equal(runDetails.builder?.id, "https://github.com/actions/runner/github-hosted");
  const invocation = runDetails.metadata?.invocationId;
  const prefix = `${sourceUrl}/actions/runs/${scope.publishRunId}/attempts/`;
  assert.ok(invocation?.startsWith(prefix), "Provenance de outro workflow run");
  const attempt = invocation.slice(prefix.length);
  assert.match(attempt, /^[1-9]\d*$/);
  assert.ok(BigInt(attempt) <= BigInt(scope.publishAttempt), "Provenance de um attempt futuro");
  assert.deepEqual(readStatement(publications[0], publicationType, pkg), {
    name: pkg.name, version: pkg.version, registry
  });

  trust.verifyBuild(builds[0].bundle, invocation);
  trust.verifyPublication(publications[0].bundle);
  return invocation;
}

async function fetchRegistry(request, url, type) {
  let response;
  try {
    response = await request(url, {
      redirect: "error",
      headers: { accept: type, "cache-control": "no-cache" },
      signal: globalThis.AbortSignal.timeout(10_000)
    });
  } catch {
    throw new PendingEvidence("consulta ao registry indisponível");
  }
  if (response.status === 429 || response.status >= 500) {
    throw new PendingEvidence(`registry HTTP ${response.status}`);
  }
  return response;
}

export function createRegistryProbe({ scope, trust, request = globalThis.fetch }) {
  return async function probe(pkg) {
    try {
      const path = `${registry}/${pkg.name}`;
      const [packumentResponse, versionResponse] = await Promise.all([
        fetchRegistry(request, path, "application/json"),
        fetchRegistry(request, `${path}/${pkg.version}`, "application/json")
      ]);
      assert.equal(packumentResponse.status, 200, "Packument do pacote conhecido indisponível");
      const packument = await packumentResponse.json();
      assert.equal(packument.name, pkg.name);
      assert.ok(packument.versions && typeof packument.versions === "object");
      const exists = Object.hasOwn(packument.versions, pkg.version);
      if (versionResponse.status === 404 && !exists) return { state: "absent" };
      if ((versionResponse.status === 404 && exists) || (versionResponse.status === 200 && !exists)) {
        return { state: "pending", reason: "registry com visibilidade inconsistente da versão" };
      }
      assert.equal(versionResponse.status, 200, "Metadados da versão indisponíveis");
      const version = await versionResponse.json();
      assert.equal(version.name, pkg.name);
      assert.equal(version.version, pkg.version);
      assert.equal(version.gitHead, scope.commit, "gitHead diverge do candidato");
      assert.equal(version.repository?.url, `git+${sourceUrl}.git`);
      assert.equal(version.repository?.directory, pkg.directory);
      if (pkg.name === "uiux-base") {
        assert.equal(version.dependencies?.["uiux-base-app-kit"], pkg.version, "Dependência app-kit da versão diverge");
        assert.equal(packument.versions[pkg.version]?.dependencies?.["uiux-base-app-kit"], pkg.version, "Dependência app-kit do packument diverge");
      }
      const { dist } = version;
      assert.equal(dist?.integrity, sri(pkg.sha512), "dist.integrity diverge do tarball aprovado");
      assert.equal(packument.versions[pkg.version]?.dist?.integrity, dist.integrity, "Packument diverge da versão");

      const tarballUrl = `${path}/-/${pkg.file}`;
      const attestationUrl = `${registry}/-/npm/v1/attestations/${pkg.name}@${pkg.version}`;
      assert.equal(dist.tarball, tarballUrl, "Origem do tarball fora do registry esperado");
      if (!dist.attestations) return { state: "pending", reason: "registry ainda sem attestations" };
      assert.equal(dist.attestations.url, attestationUrl, "Attestations fora do registry esperado");

      const [tarball, attestations] = await Promise.all([
        fetchRegistry(request, tarballUrl, "application/octet-stream"),
        fetchRegistry(request, attestationUrl, "application/json")
      ]);
      if (tarball.status === 404 || attestations.status === 404) {
        return { state: "pending", reason: "tarball ou attestations ainda não propagados" };
      }
      assert.equal(tarball.status, 200, "Tarball indisponível");
      assert.equal(attestations.status, 200, "Attestations indisponíveis");
      const bytes = Buffer.from(await tarball.arrayBuffer());
      assert.equal(bytes.length, pkg.bytes, "Tamanho do tarball público diverge");
      assert.equal(sha512(bytes), pkg.sha512, "SHA-512 do tarball público diverge");
      const invocation = verifyAttestations(await attestations.json(), pkg, scope, trust);
      return { state: "verified", proof: { gitHead: version.gitHead, sha512: pkg.sha512, invocation } };
    } catch (error) {
      return { state: error instanceof PendingEvidence ? "pending" : "blocked", reason: error.message };
    }
  };
}

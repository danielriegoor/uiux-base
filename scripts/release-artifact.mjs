import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { copyFile, cp, lstat, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import process from "node:process";
import { promisify } from "node:util";
import { tarExecutable } from "./package-npm-pack.mjs";

const execute = promisify(execFile);
export const repository = "danielriegoor/uiux-base";
export const sourceUrl = `https://github.com/${repository}`;
export const ciWorkflow = ".github/workflows/ci.yml";
export const publishWorkflow = ".github/workflows/publish.yml";
export const releasePackages = [
  { name: "uiux-base-app-kit", directory: "packages/app-kit" },
  { name: "uiux-base", directory: "packages/ui" }
];

export function sha512(bytes) {
  return createHash("sha512").update(bytes).digest("hex");
}

export function sri(digest) {
  assert.match(digest ?? "", /^[0-9a-f]{128}$/);
  return `sha512-${Buffer.from(digest, "hex").toString("base64")}`;
}

export function releaseVersion(tag) {
  assert.match(tag ?? "", /^v(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/, "Tag estável inválida");
  return tag.slice(1);
}

export function assertReleaseScope({ project, repositoryId, commit, tag, ciRunId, ciAttempt }) {
  assert.equal(project, repository);
  assert.match(repositoryId ?? "", /^[1-9]\d*$/);
  assert.match(commit ?? "", /^[0-9a-f]{40}$/);
  assert.match(ciRunId ?? "", /^[1-9]\d*$/);
  assert.match(ciAttempt ?? "", /^[1-9]\d*$/);
  return releaseVersion(tag);
}

function assertPackageManifest(manifest, pkg, version, commit) {
  assert.equal(manifest.name, pkg.name);
  assert.equal(manifest.version, version);
  assert.equal(manifest.gitHead, commit);
  assert.equal(manifest.repository?.url, `git+${sourceUrl}.git`);
  assert.equal(manifest.repository?.directory, pkg.directory);
  assert.equal(manifest.private, undefined);
  assert.equal(manifest.publishConfig?.access, "public");
  assert.deepEqual(manifest.files, ["dist"]);
  if (pkg.name === "uiux-base") assert.equal(manifest.dependencies?.["uiux-base-app-kit"], version);
}

async function inspectTarball(path) {
  assert.ok((await lstat(path)).isFile(), "Tarball deve ser um arquivo regular");
  const bytes = await readFile(path);
  const { stdout } = await execute(tarExecutable, ["-xOf", path, "package/package.json"]);
  return { manifest: JSON.parse(stdout), digest: sha512(bytes), bytes: bytes.length };
}

function manifestHeader(scope) {
  return {
    schemaVersion: 1,
    repository,
    repositoryId: scope.repositoryId,
    commit: scope.commit,
    tag: scope.tag,
    ci: { workflow: ciWorkflow, runId: scope.ciRunId, attempt: scope.ciAttempt }
  };
}

export async function packRelease(root, output, scope, npmExecutable) {
  const version = assertReleaseScope(scope);
  const directory = resolve(output);
  await mkdir(directory);
  const staging = await mkdtemp(join(tmpdir(), "uiux-release-pack-"));
  try {
    const packages = [];
    for (const pkg of releasePackages) {
      const source = join(root, pkg.directory);
      const manifest = { ...JSON.parse(await readFile(join(source, "package.json"), "utf8")), gitHead: scope.commit };
      assertPackageManifest(manifest, pkg, version, scope.commit);
      const stage = join(staging, pkg.name);
      await mkdir(stage);
      await Promise.all([
        writeFile(join(stage, "package.json"), JSON.stringify(manifest, null, 2) + "\n"),
        cp(join(source, "dist"), join(stage, "dist"), {
          recursive: true,
          async filter(path) {
            const entry = await lstat(path);
            assert.ok(entry.isFile() || entry.isDirectory(), "dist contém uma entrada que não é arquivo ou diretório");
            return true;
          }
        }),
        ...["README.md", "LICENSE", "CHANGELOG.md"].map(file => copyFile(join(source, file), join(stage, file)))
      ]);
      const { stdout } = await execute(process.execPath, [
        npmExecutable, "pack", stage, "--pack-destination", directory, "--json"
      ], { cwd: staging, maxBuffer: 4 * 1024 * 1024 });
      const result = JSON.parse(stdout);
      const packedEntries = Array.isArray(result) ? result : Object.values(result);
      assert.equal(packedEntries.length, 1);
      const [{ name, filename, integrity }] = packedEntries;
      assert.equal(name, pkg.name);
      assert.equal(filename, `${pkg.name}-${version}.tgz`);
      const packed = await inspectTarball(join(directory, filename));
      assert.deepEqual(packed.manifest, manifest);
      assert.equal(integrity, sri(packed.digest));
      packages.push({ name: pkg.name, version, file: filename, bytes: packed.bytes, sha512: packed.digest });
    }
    const manifest = { ...manifestHeader(scope), packages };
    await writeFile(join(directory, "release-manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
    return manifest;
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}

export async function loadReleaseArtifact(directory, scope) {
  const version = assertReleaseScope(scope);
  const { packages, ...header } = JSON.parse(await readFile(join(directory, "release-manifest.json"), "utf8"));
  assert.deepEqual(header, manifestHeader(scope), "Manifesto do CI diverge da Release aprovada");
  assert.deepEqual(packages?.map(item => item.name), releasePackages.map(item => item.name));
  return Promise.all(packages.map(async (entry, index) => {
    const pkg = releasePackages[index];
    assert.equal(entry.version, version);
    assert.equal(entry.file, `${pkg.name}-${version}.tgz`);
    const file = resolve(directory, entry.file);
    const packed = await inspectTarball(file);
    assert.equal(packed.bytes, entry.bytes, `${pkg.name}: tamanho divergente`);
    assert.equal(packed.digest, entry.sha512, `${pkg.name}: SHA-512 divergente`);
    assertPackageManifest(packed.manifest, pkg, version, scope.commit);
    return { ...entry, directory: pkg.directory, archive: file };
  }));
}

if (import.meta.main) {
  const env = process.env;
  assert.equal(env.GITHUB_EVENT_NAME, "push");
  assert.equal(env.GITHUB_REF, "refs/heads/main");
  const [output, tag, npmExecutable] = process.argv.slice(2);
  const manifest = await packRelease(process.cwd(), output, {
    project: env.GITHUB_REPOSITORY,
    repositoryId: env.GITHUB_REPOSITORY_ID,
    commit: env.GITHUB_SHA,
    tag,
    ciRunId: env.GITHUB_RUN_ID,
    ciAttempt: env.GITHUB_RUN_ATTEMPT
  }, npmExecutable);
  process.stdout.write(JSON.stringify(manifest) + "\n");
}

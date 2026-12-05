import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { lstat, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";

export function anonymousNpmEnvironment(parent, directory) {
  const env = Object.fromEntries(Object.entries(parent).filter(([name]) =>
    !/^npm_config_/i.test(name) &&
    !/^(?:NPM_TOKEN|NPM_AUTH_TOKEN|NODE_AUTH_TOKEN|GH_TOKEN|GITHUB_TOKEN|ACTIONS_ID_TOKEN_REQUEST_TOKEN|ACTIONS_RUNTIME_TOKEN)$/i.test(name)
  ));
  return { ...env, NPM_CONFIG_REGISTRY: "https://registry.npmjs.org/",
    NPM_CONFIG_USERCONFIG: join(directory, ".anonymous-user.npmrc"),
    NPM_CONFIG_GLOBALCONFIG: join(directory, ".anonymous-global.npmrc") };
}

export function assertPackagedPaths(paths, requiredFiles) {
  const packedPaths = new Set(paths);
  for (const path of packedPaths) {
    assert.ok(typeof path === "string" && path && !path.startsWith("/") &&
      !path.includes("\\") && !path.split("/").includes(".."), "Caminho de pacote inválido");
    assert.ok(!/(?:^|\/)(?:src|test-fixtures)(?:\/|$)/.test(path) &&
      !/\.(?:test|spec)\.(?:[jt]sx?|d\.ts)(?:\.map)?$/.test(path),
    `Pacote não deve distribuir fonte/teste: ${path}`);
  }
  for (const file of requiredFiles) assert.ok(packedPaths.has(file), `Pacote deve incluir ${file}`);
}

export function parseConsumerInput(args) {
  if (!args.length) return undefined;
  assert.equal(args.length, 2, "Use somente --tarballs-dir <diretório aprovado>");
  assert.equal(args[0], "--tarballs-dir");
  assert.ok(args[1]?.trim());
  return resolve(args[1]);
}

// This checks local bytes, not CI identity. The release verifier authenticates
// the artifact/run/commit before invoking this consumer harness.
export async function loadConsumerTarballs(directory, definitions) {
  const { packages } = JSON.parse(await readFile(join(directory, "release-manifest.json"), "utf8"));
  assert.deepEqual(packages?.map(item => item.name), definitions.map(item => item.name));
  return Promise.all(packages.map(async (entry, index) => {
    const expected = definitions[index];
    assert.equal(entry.version, expected.version);
    assert.equal(entry.file, `${expected.name}-${expected.version}.tgz`);
    assert.match(entry.sha512 ?? "", /^[0-9a-f]{128}$/);
    const path = join(directory, entry.file);
    assert.ok((await lstat(path)).isFile(), "Tarball aprovado deve ser arquivo regular");
    const content = await readFile(path);
    assert.equal(content.length, entry.bytes);
    assert.equal(createHash("sha512").update(content).digest("hex"), entry.sha512);
    return { ...entry, content };
  }));
}

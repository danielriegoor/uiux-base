import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { createHash } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { anonymousNpmEnvironment, assertPackagedPaths, loadConsumerTarballs, parseConsumerInput } from "./package-consumer-input.mjs";

const definitions = [{ name: "uiux-base-app-kit", version: "0.3.0" }, { name: "uiux-base", version: "0.3.0" }];

test("anonymous consumer isolates config and credentials without mutating the parent", () => {
  const parent = { Path: "tools", npm_execpath: "npm-cli.js", NODE_AUTH_TOKEN: "fixture",
    NPM_TOKEN: "fixture", GITHUB_TOKEN: "fixture", npm_config_registry: "https://private.invalid",
    NPM_CONFIG_USERCONFIG: "user-private-config" };
  const env = anonymousNpmEnvironment(parent, "/consumer");
  assert.equal(env.NODE_AUTH_TOKEN, undefined);
  assert.equal(env.NPM_TOKEN, undefined);
  assert.equal(env.GITHUB_TOKEN, undefined);
  assert.equal(env.npm_config_registry, undefined);
  assert.equal(env.NPM_CONFIG_REGISTRY, "https://registry.npmjs.org/");
  assert.notEqual(env.NPM_CONFIG_USERCONFIG, parent.NPM_CONFIG_USERCONFIG);
  assert.equal(env.npm_execpath, parent.npm_execpath);
  assert.equal(env.Path, parent.Path);
  assert.equal(parent.NODE_AUTH_TOKEN, "fixture");
});

test("checks the selected archive inventory, including forbidden and missing files", () => {
  const required = ["dist/index.js", "dist/index.d.ts"];
  assert.doesNotThrow(() => assertPackagedPaths(["package.json", ...required], required));
  for (const paths of [
    ["package.json", "dist/index.js"],
    [...required, "dist/test-fixtures/extra.ts"],
    [...required, "dist/example.test.js"],
    [...required, "dist/src/private.ts"],
    [...required, "src/private.ts"],
    [...required, "../outside"]
  ]) assert.throws(() => assertPackagedPaths(paths, required));
});

async function fixture(run) {
  const directory = await mkdtemp(join(tmpdir(), "uiux-consumer-input-"));
  const packages = await Promise.all(definitions.map(async ({ name, version }) => {
    const file = `${name}-${version}.tgz`;
    const bytes = Buffer.from(`sample:${name}`);
    await writeFile(join(directory, file), bytes);
    return { name, version, file, bytes: bytes.length, sha512: createHash("sha512").update(bytes).digest("hex") };
  }));
  const save = () => writeFile(join(directory, "release-manifest.json"), JSON.stringify({ packages }));
  await save();
  try { await run({ directory, packages, save }); }
  finally { await rm(directory, { recursive: true, force: true }); }
}

test("default stays workspace; explicit artifact input rejects ambiguous flags", () => {
  assert.equal(parseConsumerInput([]), undefined);
  assert.equal(typeof parseConsumerInput(["--tarballs-dir", "approved"]), "string");
  for (const args of [["--tarballs-dir"], ["--other", "approved"], ["--tarballs-dir", ""], ["--tarballs-dir", "a", "extra"]]) {
    assert.throws(() => parseConsumerInput(args));
  }
});

test("copies the exact two approved byte sequences for consumers", async () => fixture(async ({ directory }) => {
  const loaded = await loadConsumerTarballs(directory, definitions);
  assert.deepEqual(loaded.map(item => item.name), definitions.map(item => item.name));
  assert.equal(loaded[1].content.toString(), "sample:uiux-base");
}));

for (const [title, mutate] of [
  ["changed archive bytes", async ({ directory, packages }) => writeFile(join(directory, packages[0].file), "changed")],
  ["different digest", async ({ packages, save }) => { packages[0].sha512 = "0".repeat(128); await save(); }],
  ["path traversal", async ({ packages, save }) => { packages[0].file = "../outside.tgz"; await save(); }],
  ["another version", async ({ packages, save }) => { packages[1].version = "0.2.0"; await save(); }],
  ["unexpected package", async ({ packages, save }) => { packages[1].name = "other"; await save(); }],
  ["missing package", async ({ packages, save }) => { packages.pop(); await save(); }]
]) {
  test(`blocks ${title} before installing consumers`, async () => fixture(async (state) => {
    await mutate(state);
    await assert.rejects(loadConsumerTarballs(state.directory, definitions));
  }));
}

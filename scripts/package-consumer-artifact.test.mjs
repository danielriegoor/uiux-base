import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import process from "node:process";
import { test } from "node:test";
import { promisify } from "node:util";
import { tarExecutable } from "./package-npm-pack.mjs";

const execute = promisify(execFile);
const root = resolve(import.meta.dirname, "..");

for (const fault of ["forbidden", "missing"]) {
  test(`consumer gate inspects ${fault} entry in the approved tgz before installing`, async () => {
    const directory = await mkdtemp(join(tmpdir(), "uiux-approved-inventory-"));
    try {
      const kit = JSON.parse(await readFile(join(root, "packages/app-kit/package.json"), "utf8"));
      const ui = JSON.parse(await readFile(join(root, "packages/ui/package.json"), "utf8"));
      const staging = join(directory, "stage");
      const payload = join(staging, "package");
      await mkdir(join(payload, "dist"), { recursive: true });
      await writeFile(join(payload, "package.json"), JSON.stringify({ ...kit, gitHead: "a".repeat(40) }));
      await Promise.all(["README.md", "LICENSE", "CHANGELOG.md", "dist/index.js"].map(path =>
        writeFile(join(payload, path), "fixture")
      ));
      if (fault === "forbidden") {
        await writeFile(join(payload, "dist/index.d.ts"), "export {};");
        await writeFile(join(payload, "dist/example.test.js"), "fixture");
      }
      const file = `${kit.name}-${kit.version}.tgz`;
      await execute(tarExecutable, ["-czf", join(directory, file), "-C", staging, "package"]);
      // Only the first archive should be inspected: a bad inventory must stop
      // before the second archive or any dependency installation is attempted.
      const uiFile = `${ui.name}-${ui.version}.tgz`;
      await writeFile(join(directory, uiFile), Buffer.from("not reached"));
      const packages = await Promise.all([{ ...kit, file }, { ...ui, file: uiFile }].map(async (pkg) => {
        const bytes = await readFile(join(directory, pkg.file));
        return { name: pkg.name, version: pkg.version, file: pkg.file, bytes: bytes.length,
          sha512: createHash("sha512").update(bytes).digest("hex") };
      }));
      await writeFile(join(directory, "release-manifest.json"), JSON.stringify({ packages }));
      await assert.rejects(execute(process.execPath,
        [join(root, "scripts/check-package.mjs"), "--tarballs-dir", directory], { cwd: root }), (error) => {
        assert.equal(error.code, 1);
        assert.match(error.stderr, fault === "forbidden" ? /fonte\/teste: dist\/example\.test\.js/ : /deve incluir dist\/index\.d\.ts/);
        assert.doesNotMatch(error.stdout, /package-consumer React/);
        return true;
      });
    } finally {
      assert.ok(resolve(directory).startsWith(resolve(tmpdir(), "uiux-approved-inventory-")));
      await rm(directory, { recursive: true, force: true });
    }
  });
}

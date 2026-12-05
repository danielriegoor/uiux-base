import assert from "node:assert/strict";
import { test } from "node:test";
import { parseNpmPack } from "./package-npm-pack.mjs";

const packed = { filename: "uiux-base-0.3.0.tgz", files: [{ path: "dist/index.js" }] };
test("reads the npm12 result indexed by package name", () => assert.deepEqual(parseNpmPack(JSON.stringify({ "uiux-base": packed })), packed));
test("accepts a single archive object", () => assert.deepEqual(parseNpmPack(JSON.stringify(packed)), packed));
test("reads the npm11 array result", () => assert.deepEqual(parseNpmPack(JSON.stringify([packed])), packed));
test("rejects missing or multiple archives instead of picking the first", () => {
  for (const value of [[], [packed, packed], {}, null, { filename: "../outside.tgz" }]) {
    assert.throws(() => parseNpmPack(JSON.stringify(value)));
  }
});

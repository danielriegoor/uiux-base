import assert from "node:assert/strict";
import { join } from "node:path";
import process from "node:process";

// Git Bash also ships GNU tar, which treats C: as a remote archive host.
export const tarExecutable = process.platform === "win32"
  ? join(process.env.SystemRoot ?? "C:/Windows", "System32", "tar.exe") : "tar";

export function parseNpmPack(output) {
  const value = JSON.parse(output);
  const entries = Array.isArray(value) ? value
    : value?.filename ? [value] : Object.values(value ?? {});
  assert.equal(entries.length, 1, "Esperado exatamente um tarball");
  const [packed] = entries;
  assert.match(packed?.filename ?? "", /^[a-zA-Z0-9][a-zA-Z0-9._-]*\.tgz$/);
  return packed;
}

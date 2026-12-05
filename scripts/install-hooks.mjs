import { execFileSync, spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { resolve } from "node:path";
import process from "node:process";

const root = realpathSync(resolve(import.meta.dirname, ".."));
const gitRoot = realpathSync(execFileSync("git", ["rev-parse", "--show-toplevel"], {
  cwd: root, encoding: "utf8"
}).trim());
if (gitRoot !== root || realpathSync(process.env.INIT_CWD ?? process.cwd()) !== root) {
  throw new Error("Execute npm run hooks:install na raiz do uiux-base.");
}
const current = spawnSync("git", ["config", "--null", "--get", "core.hooksPath"], {
  cwd: root, encoding: "utf8"
});
if (current.error || ![0, 1].includes(current.status) || current.stderr) {
  throw new Error("Falha ao consultar core.hooksPath.", { cause: current.error });
}
if (current.status === 0 && current.stdout !== ".githooks\0") {
  throw new Error("core.hooksPath já aponta para outro diretório. Preserve ou revise essa configuração antes da instalação.");
}
execFileSync("git", ["config", "--local", "core.hooksPath", ".githooks"], {
  cwd: root, stdio: "inherit"
});
process.stdout.write("Hooks deste repositório configurados em .githooks.\n");

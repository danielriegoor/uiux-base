import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import process from "node:process";
import test from "node:test";
import { createImpactPlan, verifyMarkdownLinks } from "./check-impact.mjs";

// A fixture Git invocation must not inherit the candidate index from pre-commit.
for (const variable of execFileSync("git", ["rev-parse", "--local-env-vars"], { encoding: "utf8" }).trim().split(/\r?\n/)) {
  delete process.env[variable];
}

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "uiux-impact-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  function git(...args) {
    return execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
  }
  function write(path, content) {
    const target = join(root, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
  git("init", "--quiet");
  git("config", "user.email", "fixture@example.test");
  git("config", "user.name", "Impact fixture");
  git("config", "core.autocrlf", "false");
  git("config", "core.hooksPath", ".fixture-hooks");
  write("package.json", JSON.stringify({ workspaces: ["apps/*", "packages/*"] }));
  write("package-lock.json", "{}");
  const manifests = [
    ["packages/app-kit", "uiux-base-app-kit", {}],
    ["packages/ui", "uiux-base", { "uiux-base-app-kit": "0.2.0" }],
    ["apps/demo", "demo", { "uiux-base": "0.2.0" }],
    ["apps/starter", "starter", { "uiux-base": "0.2.0" }],
  ];
  for (const [directory, name, dependencies] of manifests) {
    write(`${directory}/package.json`, JSON.stringify({
      name, dependencies, scripts: { lint: "lint", build: "tsc && vite build", test: "vitest run" }
    }));
  }
  write("docs/guide.md", "# Introdução\n\n[Leia](../README.md#uso)");
  write("README.md", "# Uso");
  write("packages/app-kit/src/hooks/useState.ts", "export const useState = () => 1;");
  write("packages/app-kit/src/Other.ts", "export const Other = () => 1;");
  write("packages/app-kit/src/index.ts",
    'export { useState as usePublicState } from "./hooks/useState";\nexport { Other } from "./Other";');
  write("packages/app-kit/src/hooks/useState.test.ts",
    'import { usePublicState } from "../index";\nusePublicState();');
  write("packages/app-kit/src/Other.test.ts", 'import { Other } from "./index";\nOther();');
  write("packages/ui/src/index.ts", 'export * from "uiux-base-app-kit";');
  write("apps/demo/src/App.ts", 'import { usePublicState } from "uiux-base";\nusePublicState();');
  write("apps/demo/src/App.test.ts", 'import "./App";');
  write("apps/demo/src/fixtures.test.ts", "export {};");
  write("apps/starter/src/App.test.ts", 'import { Other } from "uiux-base";\nOther();');
  git("add", ".");
  git("commit", "--quiet", "-m", "fixture");
  return { root, git, write };
}

const kanbanExport = { types: "./dist/kanban/index.d.ts", import: "./dist/kanban.js" };
const kanbanComponent = "packages/ui/src/kanban/SortableList.tsx";

function kanbanFixture(t, exports = { "./kanban": kanbanExport, "./kanban.css": "./dist/kanban.css" }) {
  const { root, git, write } = fixture(t);
  const manifest = JSON.parse(git("show", "HEAD:packages/ui/package.json"));
  write("packages/ui/package.json", JSON.stringify({ ...manifest, exports }));
  write(kanbanComponent, "export function SortableList() { return 1; }");
  write("packages/ui/src/kanban/index.ts", 'export { SortableList } from "./SortableList";');
  write("packages/ui/src/kanban/ordering.test.ts", 'import { SortableList } from "./index";\nSortableList();');
  write("apps/demo/src/patterns/kanban/KanbanLab.tsx", [
    'import { SortableList } from "uiux-base/kanban";',
    'import "uiux-base/kanban.css";',
    "export function KanbanLab() { return SortableList(); }"
  ].join("\n"));
  write("apps/demo/src/patterns/kanban/KanbanLab.test.tsx", 'import { KanbanLab } from "./KanbanLab";\nKanbanLab();');
  write("apps/demo/src/App.ts", 'export function App() { return import("./patterns/kanban/KanbanLab"); }');
  git("add", ".");
  git("commit", "--quiet", "-m", "optional workspace entrypoint");
  return { root, git, write };
}

test("export opcional seleciona o teste local, KanbanLab e App sem trazer testes alheios", (t) => {
  const { root, git, write } = kanbanFixture(t);
  write(kanbanComponent, "export function SortableList() { return 2; }");
  git("add", kanbanComponent);
  const plan = createImpactPlan(root, ["--staged"]);
  assert.equal(plan.mode, "impact");
  assert.deepEqual(plan.tests, [
    "apps/demo/src/App.test.ts",
    "apps/demo/src/patterns/kanban/KanbanLab.test.tsx",
    "packages/ui/src/kanban/ordering.test.ts"
  ]);
});

test("export de subpath sem fonte no candidato usa o gate completo", (t) => {
  const { root, git } = kanbanFixture(t);
  git("rm", "packages/ui/src/kanban/index.ts");
  const plan = createImpactPlan(root, ["--staged"]);
  assert.equal(plan.mode, "full");
  assert.ok(plan.commands.some((args) => args.join(" ") === "npm run check"));
});

test("subpath desconhecido ou export sem alvo estático local usa o gate completo", async (t) => {
  const examples = [
    ["desconhecido", {}],
    ["wildcard", { "./*": kanbanExport }],
    ["alvo externo", { "./kanban": { ...kanbanExport, types: "../app-kit/dist/index.d.ts" } }],
    ["traversal", { "./kanban": { ...kanbanExport, types: "./dist/kanban/../index.d.ts" } }]
  ];
  for (const [name, exports] of examples) {
    await t.test(name, (subtest) => {
      const { root, write } = kanbanFixture(subtest, exports);
      write(kanbanComponent, "export function SortableList() { return 2; }");
      const plan = createImpactPlan(root, []);
      assert.equal(plan.mode, "full");
      assert.ok(plan.commands.some((args) => args.join(" ") === "npm run check"));
    });
  }
});

test("docs-only valida diff e links do candidato, sem comandos npm", (t) => {
  const { root, git, write } = fixture(t);
  write("docs/guide.md", "# Guia\n\n[Uso](../README.md#uso)");
  git("add", "docs/guide.md");
  const plan = createImpactPlan(root, ["--staged"]);
  assert.equal(plan.mode, "docs");
  assert.deepEqual(plan.changedPaths, ["docs/guide.md"]);
  assert.deepEqual(plan.commands.map(([command]) => command), ["git"]);
  write("README.md", "# Rascunho ainda sem a seção Uso");
  assert.deepEqual(verifyMarkdownLinks(plan), []);
  write("docs/guide.md", "# Guia\n\n[Uso](../ausente.md)");
  git("add", "docs/guide.md");
  assert.match(verifyMarkdownLinks(createImpactPlan(root, ["--staged"])).join("\n"), /ausente\.md/);
});

test("símbolo reexportado seleciona teste local e importadores reais", (t) => {
  const { root, git, write } = fixture(t);
  write("packages/app-kit/src/hooks/useState.ts", "export const useState = () => 2;");
  git("add", "packages/app-kit/src/hooks/useState.ts");
  const plan = createImpactPlan(root, ["--staged"]);
  assert.equal(plan.mode, "impact");
  assert.deepEqual(plan.tests, [
    "apps/demo/src/App.test.ts",
    "packages/app-kit/src/hooks/useState.test.ts"
  ]);
  assert.deepEqual(plan.commands.filter((args) => args[2] === "build").map((args) => args[4]), [
    "packages/app-kit", "packages/ui", "apps/demo", "apps/starter"
  ]);
});

test("mudança de contrato no barrel valida seus consumidores", (t) => {
  const { root, write } = fixture(t);
  write("packages/app-kit/src/index.ts", 'export { Other } from "./Other";');
  const plan = createImpactPlan(root, []);
  assert.equal(plan.mode, "impact");
  assert.deepEqual(plan.tests, [
    "apps/demo/src/App.test.ts", "apps/demo/src/fixtures.test.ts", "apps/starter/src/App.test.ts",
    "packages/app-kit/src/Other.test.ts", "packages/app-kit/src/hooks/useState.test.ts"
  ]);
});

test("lockfile, policy, caminho desconhecido e base inválida acionam gate completo", (t) => {
  const { root, git, write } = fixture(t);
  for (const path of ["package-lock.json", "AGENTS.md", "unmapped.xyz"]) {
    write(path, "x");
    const plan = createImpactPlan(root, []);
    assert.equal(plan.mode, "full");
    assert.ok(plan.commands.some((args) => args.join(" ") === "npm run check"));
    assert.ok(plan.reasons.some((reason) => reason.includes(path)));
  }
  git("checkout", "--", "package-lock.json");
  rmSync(join(root, "AGENTS.md"));
  rmSync(join(root, "unmapped.xyz"));
  const plan = createImpactPlan(root, ["--base", "0".repeat(40)]);
  assert.equal(plan.mode, "full");
  assert.ok(plan.reasons.some((reason) => /base/i.test(reason)));
});

test("staged recusa runtime parcialmente staged ou untracked e verifica a raiz", (t) => {
  const { root, git, write } = fixture(t);
  const path = "apps/demo/src/App.ts";
  write(path, "export const staged = true;");
  git("add", path);
  write(path, "export const staged = false;");
  assert.throws(() => createImpactPlan(root, ["--staged"]), /apps\/demo\/src\/App\.ts/);
  git("checkout", "--", path);
  write("apps/demo/src/new.ts", "export {};");
  assert.throws(() => createImpactPlan(root, ["--staged"]), /new\.ts/);
  assert.throws(() => createImpactPlan(join(root, "apps/demo"), ["--staged"]), /raiz/);
});

test("staged e range recusam alterações ocultas pelas flags do índice Git", (t) => {
  const { root, git, write } = fixture(t);
  const assumed = "apps/demo/src/App.ts";
  const skipped = "packages/app-kit/src/Other.ts";
  git("update-index", "--assume-unchanged", assumed);
  git("update-index", "--skip-worktree", skipped);
  write(assumed, "throw new Error('hidden');");
  write(skipped, "throw new Error('hidden');");
  assert.equal(git("diff", "--name-only"), "");
  for (const args of [["--staged"], ["--base", "HEAD"]]) {
    assert.throws(() => createImpactPlan(root, args), (error) =>
      error.message.includes(assumed) && error.message.includes(skipped) && /flags do índice/.test(error.message));
  }
  assert.match(git("ls-files", "-v", "--", assumed, skipped), /^h .+\nS /);
});

test("instalador preserva core.hooksPath configurado para outro diretório", (t) => {
  const { root, git } = fixture(t);
  mkdirSync(join(root, "scripts"));
  const script = join(root, "scripts", "install-hooks.mjs");
  copyFileSync(join(import.meta.dirname, "install-hooks.mjs"), script);
  const install = spawnSync(process.execPath, [script], {
    cwd: root, encoding: "utf8", env: { ...process.env, INIT_CWD: root }
  });
  assert.equal(install.status, 1);
  assert.match(install.stderr, /core\.hooksPath/);
  assert.equal(git("config", "--get", "core.hooksPath"), ".fixture-hooks");
});

test("base e head fixam o candidato e diff inclui os dois lados de uma renomeação", (t) => {
  const { root, git } = fixture(t);
  const base = git("rev-parse", "HEAD");
  git("mv", "docs/guide.md", "docs/guia atualizado.md");
  git("commit", "--quiet", "-m", "rename");
  const head = git("rev-parse", "HEAD");
  const plan = createImpactPlan(root, ["--base", base, "--head", head]);
  assert.equal(plan.mode, "docs");
  assert.deepEqual(plan.changedPaths, ["docs/guia atualizado.md", "docs/guide.md"]);
  assert.throws(() => createImpactPlan(root, ["--base", base, "--head", base]), /HEAD/);
});

test("pre-push de branch inédita usa a base comum com origin/main ou valida o gate completo", (t) => {
  const { root, git, write } = fixture(t);
  const base = git("rev-parse", "HEAD");
  write("docs/guide.md", "# Atualizado");
  git("add", "docs/guide.md");
  git("commit", "--quiet", "-m", "docs");
  const head = git("rev-parse", "HEAD");
  const ref = "refs/heads/codex/slice";
  const input = `${ref} ${head} ${ref} ${"0".repeat(40)}\n`;
  const args = ["--push", "--remote", "origin"];
  assert.equal(createImpactPlan(root, args, input).mode, "full");
  git("update-ref", "refs/remotes/origin/main", base);
  const plan = createImpactPlan(root, args, input);
  assert.equal(plan.mode, "docs");
  assert.deepEqual(plan.changedPaths, ["docs/guide.md"]);
  assert.ok(plan.reasons.some((reason) => reason.includes(base) && reason.includes("origin/main")));
  assert.equal(createImpactPlan(root, ["--base", "0".repeat(40)], input).mode, "full");
});

test("CSS amplia aos testes dos consumidores sem selecionar workspaces independentes", (t) => {
  const { root, write } = fixture(t);
  write("packages/ui/src/styles/new.css", ".example { display: flex; }");
  const plan = createImpactPlan(root, []);
  assert.equal(plan.mode, "impact");
  assert.deepEqual(plan.tests, [
    "apps/demo/src/App.test.ts", "apps/demo/src/fixtures.test.ts", "apps/starter/src/App.test.ts"
  ]);
  assert.ok(plan.reasons.some((reason) => reason.includes("estilo")));
});

test("inicializador alcançado por helper afeta a avaliação dos barrels e de outros exports", (t) => {
  const { root, git, write } = fixture(t);
  write("packages/app-kit/src/Eager.ts", 'import { useState } from "./hooks/useState";\nexport const eager = useState();');
  write("packages/app-kit/src/index.ts", [
    'export { useState as usePublicState } from "./hooks/useState";',
    'export { eager } from "./Eager";',
    'export { Other } from "./Other";'
  ].join("\n"));
  git("add", ".");
  git("commit", "--quiet", "-m", "initializer");
  write("packages/app-kit/src/hooks/useState.ts", "export const useState = () => 2;");
  const plan = createImpactPlan(root, []);
  assert.equal(plan.mode, "impact");
  assert.ok(plan.tests.includes("apps/starter/src/App.test.ts"));
});

test("remoção de destino de link em código também ativa a checagem da documentação", (t) => {
  const { root, git, write } = fixture(t);
  write("packages/ui/src/example.ts", "export const example = true;");
  write("docs/guide.md", "# Guia\n\n[Exemplo](../packages/ui/src/example.ts)");
  git("add", ".");
  git("commit", "--quiet", "-m", "linked example");
  git("rm", "packages/ui/src/example.ts");
  const plan = createImpactPlan(root, ["--staged"]);
  assert.equal(plan.mode, "impact");
  assert.equal(plan.validateDocs, true);
  assert.match(verifyMarkdownLinks(plan).join("\n"), /example\.ts/);
});

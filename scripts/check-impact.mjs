import { execFileSync, spawnSync } from "node:child_process";
import { realpathSync, readFileSync } from "node:fs";
import { join, posix, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { findAffectedTests } from "./check-impact-graph.mjs";
import { validateLinks } from "./check-impact-links.mjs";

const directSource = /^src\/.+\.[cm]?[jt]sx?$/;
const outputInputs = /^(?:src\/(?:styles|tokens)\/|public\/)|\.css$|^index\.html$/;
const policy = /(?:^|\/)(?:AGENTS|CLAUDE)\.md$/i;
const documentation = [
  /^docs\/.*\.md$/,
  /^\.changeset\/[^/]+\.md$/,
  /^(?:(?:apps|packages)\/[^/]+\/)?(?:README|CHANGELOG)\.md$/,
  /^packages\/app-kit\/src\/feature-template\/README\.md$/,
];

function git(root, ...args) {
  return execFileSync("git", args, {
    cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"]
  });
}

function paths(root, ...args) {
  return git(root, ...args).split("\0").filter(Boolean);
}

function sorted(values) {
  return [...new Set(values)].sort();
}

function commit(root, ref) {
  if (!ref || /^0+$/.test(ref)) return null;
  try {
    return git(root, "rev-parse", "--verify", "--end-of-options", `${ref}^{commit}`).trim();
  } catch {
    return null;
  }
}

function mergeBase(root, base, head) {
  try {
    return git(root, "merge-base", base, head).trim();
  } catch {
    return null;
  }
}

function docsOnly(path) {
  return !policy.test(path) && documentation.some((pattern) => pattern.test(path));
}

function changedInWorktree(root) {
  return sorted([
    ...paths(root, "diff", "--name-only", "--no-renames", "-z", "--"),
    ...paths(root, "ls-files", "--others", "--exclude-standard", "-z", "--")
  ]);
}

function verifyWorktree(root, mode) {
  const hidden = paths(root, "ls-files", "-v", "-z", "--")
    .filter((entry) => /^[a-zS] /.test(entry))
    .map((entry) => entry.slice(2));
  if (hidden.length) {
    throw new Error(`O candidato tem flags do índice assume-unchanged ou skip-worktree:\n${sorted(hidden).join("\n")}`);
  }
  const modified = changedInWorktree(root).filter((path) => mode !== "staged" || !docsOnly(path));
  if (mode === "range") {
    modified.push(...paths(root, "diff", "--cached", "--name-only", "--no-renames", "-z", "--"));
  }
  if (modified.length) {
    throw new Error(`Candidato divergente da árvore de trabalho:\n${sorted(modified).join("\n")}`);
  }
}

function candidateDiff(root, options, input) {
  const head = commit(root, "HEAD");
  const mode = options.staged ? "staged" : options.base !== undefined || options.push ? "range" : "working";
  const candidate = { mode, head, changedPaths: [], commands: [], fullReasons: [], notes: [] };
  const diff = ["diff", "--name-only", "--no-renames", "-z"];
  const check = ["git", "diff", "--check"];
  if (mode === "staged") {
    verifyWorktree(root, mode);
    candidate.tree = git(root, "write-tree").trim();
    candidate.changedPaths = sorted(paths(root, ...diff, "--cached", "--"));
    candidate.commands.push([...check, "--cached", "--"]);
    if (!head) candidate.fullReasons.push("Commit inicial sem base para restringir a validação.");
    return candidate;
  }
  if (mode === "working") {
    const fromHead = head ? paths(root, ...diff, head, "--") : paths(root, ...diff, "--cached", "--");
    candidate.changedPaths = sorted([...fromHead, ...changedInWorktree(root)]);
    candidate.commands.push(head ? [...check, head, "--"] : [...check, "--cached", "--"]);
    if (!head) candidate.fullReasons.push("HEAD ausente para restringir a validação.");
    return candidate;
  }

  const updates = options.push ? input.trim().split(/\r?\n/).filter(Boolean).map((line) => {
    const fields = line.split(/\s+/);
    if (fields.length !== 4 || !/^[0-9a-f]{40,64}$/.test(fields[1]) || !/^[0-9a-f]{40,64}$/.test(fields[3])) {
      throw new Error("Formato de atualização inválido no hook pre-push.");
    }
    return { head: fields[1], base: fields[3], ref: fields[2] };
  }).filter((update) => !/^0+$/.test(update.head)) : [{ head: options.head ?? "HEAD", base: options.base }];
  if (updates.length === 0) {
    candidate.note = "Push sem novo commit, apenas remoção de refs ou nenhuma atualização.";
    return candidate;
  }
  verifyWorktree(root, mode);
  for (const update of updates) {
    if (!head || commit(root, update.head) !== head) {
      throw new Error("O head indicado deve corresponder ao HEAD da worktree usada na validação.");
    }
    let base = commit(root, update.base);
    const newOriginBranch = options.remote === "origin" && /^0+$/.test(update.base ?? "") &&
      update.ref.startsWith("refs/heads/") && update.ref !== "refs/heads/main";
    if (newOriginBranch) {
      const main = commit(root, "refs/remotes/origin/main");
      base = main && mergeBase(root, main, head);
      if (base) candidate.notes.push(`${update.ref}: primeira publicação; base comum com origin/main em ${base}.`);
    }
    const commonBase = base && mergeBase(root, base, head);
    if (!commonBase) {
      candidate.fullReasons.push("Base ausente, inválida ou sem ancestral comum. A seleção exige o gate completo.");
    } else {
      const left = options["merge-base"] ? commonBase : base;
      candidate.changedPaths.push(...paths(root, ...diff, left, head, "--"));
      candidate.commands.push([...check, left, head, "--"]);
    }
    if (update.ref?.startsWith("refs/tags/")) candidate.fullReasons.push("Atualização de tag exige o gate completo.");
  }
  candidate.changedPaths = sorted(candidate.changedPaths);
  return candidate;
}

function inventory(root, candidateMode) {
  const tracked = paths(root, "ls-files", "--cached", "-z", "--");
  if (candidateMode !== "working") return sorted(tracked);
  const deleted = new Set(paths(root, "ls-files", "--deleted", "-z", "--"));
  return sorted([
    ...tracked.filter((path) => !deleted.has(path)),
    ...paths(root, "ls-files", "--others", "--exclude-standard", "-z", "--")
  ]);
}

function readCandidate(root, mode, path) {
  return mode === "staged" ? git(root, "show", `:${path}`) : readFileSync(join(root, path), "utf8");
}

function workspacePlan(filePaths, read, changedPaths) {
  const manifest = JSON.parse(read("package.json"));
  const workspaceNames = new Map();
  const manifests = new Map();
  for (const pattern of manifest.workspaces) {
    if (!/^(?:apps|packages)\/\*$/.test(pattern)) throw new Error(`Workspace sem regra de impacto: ${pattern}`);
    const parent = pattern.split("/")[0];
    for (const file of filePaths) {
      if (!file.startsWith(`${parent}/`) || !/^[^/]+\/[^/]+\/package\.json$/.test(file)) continue;
      const folder = posix.dirname(file);
      const definition = JSON.parse(read(file));
      manifests.set(folder, definition);
      workspaceNames.set(definition.name, folder);
    }
  }
  const owner = (path) => [...manifests.keys()].find((folder) => path.startsWith(`${folder}/`));
  const changeKinds = new Map();
  const unclassified = [];
  for (const path of changedPaths) {
    const folder = owner(path);
    const relative = folder && path.slice(folder.length + 1);
    if (relative && (directSource.test(relative) || outputInputs.test(relative))) {
      changeKinds.set(path, outputInputs.test(relative) ? "output" : "source");
    } else {
      unclassified.push(path);
    }
  }
  if (unclassified.length) {
    throw new Error(`Configuração, dependência, política ou caminho sem regra de impacto: ${unclassified.join(", ")}.`);
  }
  const dependencies = new Map([...manifests].map(([folder, definition]) => [
    folder, new Set(
      ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"]
        .flatMap((key) => Object.keys(definition[key] ?? {}))
        .map((name) => workspaceNames.get(name)).filter(Boolean)
    )
  ]));
  const tests = findAffectedTests({
    paths: filePaths.filter((path) => owner(path) && path.includes("/src/")),
    changedPaths, read, workspaceNames
  });
  if (tests.uncertain) throw new Error("Importação dinâmica ou origem não resolvida com segurança.");
  for (const [file, target] of tests.imports) {
    const importer = owner(file);
    const imported = owner(target);
    if (importer && imported && importer !== imported) dependencies.get(importer).add(imported);
  }
  function consumers(folder) {
    const found = new Set([folder]);
    for (const member of found) {
      for (const [consumer, requires] of dependencies) {
        if (requires.has(member)) found.add(consumer);
      }
    }
    return found;
  }

  const affectedWorkspaces = new Set();
  const reasons = [];
  let packageOutputs = false;
  for (const path of changedPaths) {
    const folder = owner(path);
    const isTest = /\.(?:test|spec)\.[cm]?[jt]sx?$/.test(path);
    const barrel = /\/index\.[cm]?[jt]sx?$/.test(path);
    const output = changeKinds.get(path) === "output";
    const affected = isTest ? [folder] : [...consumers(folder)];
    affected.forEach((workspace) => affectedWorkspaces.add(workspace));
    reasons.push(`${path}: validação de ${affected.join(", ")}.`);
    const unresolvedImpact = !tests.covered.has(path);
    if (!isTest && (output || barrel || tests.broad.has(path) || unresolvedImpact)) {
      reasons.push(`${path}: suíte dos workspaces afetados por entrada pública, estilo ou alcance de execução indeterminado.`);
      for (const test of tests.inventory) {
        if (affected.includes(owner(test))) tests.selected.set(test, path);
      }
    }
    if ((output || barrel) && manifests.get(folder).publishConfig?.access === "public") packageOutputs = true;
  }
  for (const test of tests.selected.keys()) affectedWorkspaces.add(owner(test));
  const builds = new Set();
  const visiting = new Set();
  function addBuild(folder) {
    if (builds.has(folder)) return;
    if (visiting.has(folder)) throw new Error(`Dependência circular entre workspaces: ${folder}`);
    visiting.add(folder);
    for (const dependency of dependencies.get(folder)) addBuild(dependency);
    visiting.delete(folder);
    builds.add(folder);
  }
  for (const folder of affectedWorkspaces) addBuild(folder);
  const commands = [
    ...sorted(affectedWorkspaces).map((folder) => ["npm", "run", "lint", "--workspace", folder]),
    ...[...builds].flatMap((folder) => {
      const scripts = manifests.get(folder).scripts;
      const build = ["npm", "run", "build", "--workspace", folder];
      if (scripts.typecheck && !/\bnpm run typecheck\b/.test(scripts.build)) {
        return [["npm", "run", "typecheck", "--workspace", folder], build];
      }
      return [build];
    }),
  ];
  const selectedTests = sorted(tests.selected.keys());
  for (const folder of sorted(affectedWorkspaces)) {
    const workspaceTests = selectedTests.filter((path) => owner(path) === folder);
    if (!workspaceTests.length) continue;
    commands.push(["npm", "run", "test", "--workspace", folder, "--",
      ...workspaceTests.map((path) => path.slice(folder.length + 1))]);
    for (const path of workspaceTests) reasons.push(`${path}: selecionado por ${tests.selected.get(path)}.`);
  }
  if (packageOutputs) {
    for (const gate of ["check:package", "lint:packages", "check:types"]) commands.push(["npm", "run", gate]);
  }
  return { commands, reasons, tests: selectedTests };
}

export function createImpactPlan(root, args, input = "") {
  root = realpathSync(root);
  if (root !== realpathSync(git(root, "rev-parse", "--show-toplevel").trim())) {
    throw new Error("Execute a validação na raiz desta worktree.");
  }
  const { values: options } = parseArgs({
    args,
    options: {
      staged: { type: "boolean" }, base: { type: "string" }, head: { type: "string" },
      "merge-base": { type: "boolean" }, push: { type: "boolean" }, remote: { type: "string" }, plan: { type: "boolean" }
    }
  });
  const hasBase = options.base !== undefined;
  if (Number(Boolean(options.staged)) + Number(hasBase) + Number(Boolean(options.push)) > 1 ||
    (!hasBase && (options.head !== undefined || options["merge-base"])) || (options.remote && !options.push)) {
    throw new Error("Escolha --staged, --base <ref> [--head <ref>] [--merge-base] ou --push.");
  }
  const candidate = candidateDiff(root, options, input);
  const { changedPaths, commands, fullReasons, notes } = candidate;
  const reasons = [...notes, ...fullReasons];
  const plan = {
    root,
    mode: "none",
    candidate: candidate.mode,
    head: candidate.head,
    tree: candidate.tree,
    changedPaths,
    commands,
    reasons,
    tests: [],
    validateDocs: changedPaths.length > 0,
  };
  if (fullReasons.length === 0) {
    const runtime = changedPaths.filter((path) => !docsOnly(path));
    if (!runtime.length) {
      plan.mode = changedPaths.length ? "docs" : "none";
      reasons.push(candidate.note ?? (plan.validateDocs ? "Apenas Markdown com checagem de links locais." : "Diff vazio."));
      return plan;
    }
    try {
      const read = (path) => readCandidate(root, candidate.mode, path);
      const workspace = workspacePlan(inventory(root, candidate.mode), read, runtime);
      plan.mode = "impact";
      plan.tests = workspace.tests;
      reasons.push(...workspace.reasons);
      commands.push(...workspace.commands);
      return plan;
    } catch (error) {
      reasons.push(error.message);
    }
  }
  plan.mode = "full";
  plan.validateDocs = true;
  commands.push(["npm", "run", "check"]);
  return plan;
}

export function verifyMarkdownLinks(plan) {
  const candidatePaths = inventory(plan.root, plan.candidate);
  return validateLinks(candidatePaths, (path) => readCandidate(plan.root, plan.candidate, path));
}

function runPlan(plan) {
  for (const [command, ...args] of plan.commands) {
    const useNpmCli = command === "npm" && process.env.npm_execpath;
    const executable = useNpmCli || command === "node" ? process.execPath : command;
    const executableArgs = useNpmCli ? [process.env.npm_execpath, ...args] : args;
    const result = spawnSync(executable, executableArgs, { cwd: plan.root, stdio: "inherit" });
    if (result.status !== 0) throw new Error(`Falha: ${command} ${args.join(" ")}`, { cause: result.error });
  }
  if (plan.validateDocs) {
    const errors = verifyMarkdownLinks(plan);
    if (errors.length) throw new Error(errors.join("\n"));
  }
  if (plan.candidate !== "working") verifyWorktree(plan.root, plan.candidate);
  if (plan.tree && git(plan.root, "write-tree").trim() !== plan.tree) {
    throw new Error("O índice mudou durante a validação. Execute novamente.");
  }
  if (commit(plan.root, "HEAD") !== plan.head) {
    throw new Error("HEAD mudou durante a validação. Execute novamente.");
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  try {
    const root = resolve(import.meta.dirname, "..");
    const args = process.argv.slice(2);
    const invocationRoot = process.env.INIT_CWD ?? process.cwd();
    if (realpathSync(invocationRoot) !== realpathSync(root)) {
      throw new Error("Execute a validação na raiz desta worktree.");
    }
    const plan = createImpactPlan(root, args, args.includes("--push") ? readFileSync(0, "utf8") : "");
    process.stdout.write(`${JSON.stringify(plan, null, 2)}\n`);
    if (!args.includes("--plan")) runPlan(plan);
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
}

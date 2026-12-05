import assert from "node:assert/strict";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import process from "node:process";
import { spawnSync } from "node:child_process";

const root = resolve(import.meta.dirname, "..");
const optionalPeers = ["@dnd-kit/core", "@dnd-kit/sortable", "@dnd-kit/utilities"];
const kanbanRules = [
  /\.ui-kanban-board\b/,
  /\.ui-sortable-list\b/,
  // Max width of a Kanban column, authored as a utility in the optional source tree.
  /width:\s*min\(17rem,\s*(?:calc\()?100vw\s*-\s*5rem/
];
const boardExample = 'createElement(Kanban, { columns: [{ id: "lane", label: "Fila", cards: [{ id: "card" }] }], renderCard: (card) => card.id, onMove() {} })';
const listExample = 'createElement(SortableList, { items: [{ id: "item" }], renderItem: (item) => item.id, onReorder() {} })';
const packageDefinitions = [
  {
    directory: "packages/app-kit",
    name: "uiux-base-app-kit",
    requiredFiles: ["dist/index.js", "dist/index.d.ts"]
  },
  {
    directory: "packages/ui",
    name: "uiux-base",
    requiredFiles: [
      "dist/index.js",
      "dist/index.d.ts",
      "dist/components.css",
      "dist/reset.css",
      "dist/uiux-base.css",
      "dist/tokens.css",
      "dist/kanban.js",
      "dist/kanban/index.d.ts",
      "dist/kanban.css"
    ]
  }
];

function run(command, args, cwd = root) {
  const npmExecutable = process.env.npm_execpath;
  const executable = command === "npm" && npmExecutable ? process.execPath : command;
  const executableArgs = command === "npm" && npmExecutable ? [npmExecutable, ...args] : args;
  const result = spawnSync(executable, executableArgs, {
    cwd,
    encoding: "utf8",
    shell: false
  });

  if (result.status !== 0) {
    throw new Error(
      [
        `Falha: ${command} ${args.join(" ")}`,
        result.error?.message,
        result.stdout?.trim(),
        result.stderr?.trim()
      ]
        .filter(Boolean)
        .join("\n")
    );
  }

  return result.stdout.trim();
}

function installedDependencyNames(tree, names = new Set()) {
  for (const [name, dependency] of Object.entries(tree.dependencies ?? {})) {
    if (dependency.version) names.add(name);
    installedDependencyNames(dependency, names);
  }
  return names;
}

function assertKanbanRules(css, expected) {
  for (const rule of kanbanRules) {
    if (expected) assert.match(css, rule);
    else assert.doesNotMatch(css, rule);
  }
}

async function verifyConsumerBuild(directory, withKanban) {
  const entry = withKanban
    ? [
        'import { Kanban, SortableList } from "uiux-base/kanban";',
        'import "uiux-base/kanban.css";',
        `const example = createElement("main", null, ${boardExample}, ${listExample});`
      ]
    : [
        'import { Button, DashboardShell } from "uiux-base";',
        'const example = createElement(DashboardShell, null, createElement(Button, null, "Usar kit"));'
      ];
  await Promise.all([
    writeFile(join(directory, "index.html"), '<!doctype html><html lang="pt-BR"><head><title>Smoke uiux-base</title></head><body><div id="app"></div><script type="module" src="/main.mjs"></script></body></html>'),
    writeFile(join(directory, "main.mjs"), [
      'import "uiux-base/styles.css";',
      'import { createElement } from "react";',
      'import { createRoot } from "react-dom/client";',
      ...entry,
      'createRoot(document.getElementById("app")).render(example);'
    ].join("\n"))
  ]);
  run(process.execPath, [join(root, "node_modules/vite/bin/vite.js"), "build"], directory);
  const assets = join(directory, "dist/assets");
  const files = (await readdir(assets)).filter((file) => file.endsWith(".css"));
  const css = (await Promise.all(files.map((file) => readFile(join(assets, file), "utf8")))).join("\n");
  assert.match(css, /ui-status-dot/);
  assertKanbanRules(css, withKanban);
}

async function createConsumer(directory, tarballs, { reactVersion, types, kanbanPeers = [] }) {
  const withKanban = kanbanPeers.length > 0;
  await mkdir(directory, { recursive: true });
  await writeFile(
    join(directory, "package.json"),
    JSON.stringify({ name: `uiux-base-react-${reactVersion}`, private: true }, null, 2)
  );

  const dependencies = [
    `react@${reactVersion}`,
    `react-dom@${reactVersion}`,
    ...types,
    ...kanbanPeers,
    ...tarballs
  ];

  run(
    "npm",
    ["install", "--ignore-scripts", "--no-audit", "--no-fund", ...dependencies],
    directory
  );

  const installed = installedDependencyNames(JSON.parse(run("npm", ["ls", "--all", "--json"], directory)));
  for (const name of optionalPeers) assert.equal(installed.has(name), withKanban, name);

  await writeFile(
    join(directory, "smoke.mjs"),
    [
      'import assert from "node:assert/strict";',
      'import * as kit from "uiux-base";',
      'if (typeof kit.Button !== "object" && typeof kit.Button !== "function") {',
      '  throw new Error("Button nao foi exportado");',
      '}',
      'if (typeof kit.DashboardShell !== "function") {',
      '  throw new Error("DashboardShell nao foi exportado");',
      '}',
      'if (typeof kit.ThemeToggle !== "function") {',
      '  throw new Error("ThemeToggle nao foi exportado");',
      '}',
      'if ("Kanban" in kit || "SortableList" in kit) throw new Error("Opcionais expostos na raiz");',
      ...(withKanban ? [
        'const { createElement } = await import("react");',
        'const { renderToString } = await import("react-dom/server");',
        'const { Kanban, SortableList } = await import("uiux-base/kanban");',
        `assert.match(renderToString(${boardExample}), /ui-kanban-board/);`,
        `assert.match(renderToString(${listExample}), /ui-sortable-list/);`
      ] : [
        'await assert.rejects(() => import("uiux-base/kanban"), (error) =>',
        '  error.code === "ERR_MODULE_NOT_FOUND" && error.message.includes("@dnd-kit/"));'
      ]),
      `console.log("package-smoke React ${reactVersion}: ok");`
    ].join("\n")
  );
  run(process.execPath, ["smoke.mjs"], directory);

  await writeFile(
    join(directory, "smoke.tsx"),
    [
      'import { Button, DashboardShell, Sidebar, ThemeToggle, type NavigationItem, type SidebarGroup } from "uiux-base";',
      '// @ts-expect-error O módulo raiz não exporta componentes opcionais.',
      'import { Kanban as RootKanban } from "uiux-base";',
      ...(withKanban ? [
        'import type { ComponentProps } from "react";',
        'import { Kanban, SortableList } from "uiux-base/kanban";',
        'declare const board: ComponentProps<typeof Kanban>;',
        'declare const list: ComponentProps<typeof SortableList>;',
        'export const Optional = () => <><Kanban {...board} /><SortableList {...list} /></>;'
      ] : []),
      'const items: NavigationItem[] = [{ id: "home", href: "/", isCurrent: false, label: "Home" }];',
      'const groups: SidebarGroup[] = [{ label: "Inicio", items }];',
      "export const Smoke = () => (",
      '  <DashboardShell layout="workspace" sidebar={<Sidebar brand="App" groups={groups} />}>',
      '    <Button>Ok</Button><ThemeToggle theme="light" onThemeChange={() => {}} />',
      '  </DashboardShell>',
      ");"
    ].join("\n")
  );
  await writeFile(
    join(directory, "tsconfig.json"),
    JSON.stringify(
      {
        compilerOptions: {
          jsx: "react-jsx",
          lib: ["ES2022", "DOM"],
          module: "ESNext",
          moduleResolution: "Bundler",
          noEmit: true,
          skipLibCheck: false,
          strict: true,
          target: "ES2022"
        },
        include: ["smoke.tsx"]
      },
      null,
      2
    )
  );
  run(
    process.execPath,
    [join(root, "node_modules/typescript/bin/tsc"), "--project", "tsconfig.json"],
    directory
  );
  await verifyConsumerBuild(directory, withKanban);
  process.stdout.write(`package-consumer React ${reactVersion} ${withKanban ? "com Kanban/SSR" : "sem peers opcionais"}: npm ls, ESM, TS, Vite e CSS ok\n`);
}

const tempDirectory = await mkdtemp(join(tmpdir(), "uiux-base-package-"));

try {
  const tarballs = [];
  const kanbanPeers = [];

  for (const definition of packageDefinitions) {
    const manifestPath = join(root, definition.directory, "package.json");
    const manifest = JSON.parse(await readFile(manifestPath, "utf8"));

    assert.equal(manifest.name, definition.name);
    assert.equal(manifest.private, undefined, `${definition.name} nao pode ser privado`);
    assert.equal(manifest.publishConfig?.access, "public");
    assert.equal(manifest.license, "MIT");
    assert.equal(manifest.files?.length, 1);
    assert.equal(manifest.files[0], "dist");
    assert.equal(manifest.dependencies?.zod, undefined);
    assert.equal(manifest.dependencies?.recharts, undefined);

    if (definition.name === "uiux-base") {
      assert.equal(manifest.exports?.["./styles.css"], "./dist/uiux-base.css");
      assert.equal(manifest.exports?.["./tokens.css"], "./dist/tokens.css");
      assert.equal(manifest.exports?.["./reset.css"], "./dist/reset.css");
      assert.equal(manifest.exports?.["./components.css"], "./dist/components.css");
      assert.deepEqual(manifest.exports?.["./kanban"], {
        types: "./dist/kanban/index.d.ts",
        import: "./dist/kanban.js"
      });
      assert.equal(manifest.exports?.["./kanban.css"], "./dist/kanban.css");
      assert.ok(manifest.sideEffects?.includes("**/*.css"));
      for (const name of optionalPeers) {
        assert.equal(manifest.dependencies?.[name], undefined, name);
        assert.equal(manifest.peerDependenciesMeta?.[name]?.optional, true, name);
        assert.ok(manifest.peerDependencies?.[name], name);
        assert.match(manifest.devDependencies?.[name] ?? "", /^\d+\.\d+\.\d+$/, name);
        kanbanPeers.push(`${name}@${manifest.devDependencies[name]}`);
      }
    } else {
      for (const name of optionalPeers) {
        assert.equal(manifest.dependencies?.[name], undefined, name);
        assert.equal(manifest.peerDependencies?.[name], undefined, name);
      }
    }

    const output = run("npm", [
      "pack",
      join(root, definition.directory),
      "--pack-destination",
      tempDirectory,
      "--json"
    ]);
    const [{ filename, files }] = JSON.parse(output);
    const packedPaths = new Set(files.map((file) => file.path));

    for (const requiredFile of definition.requiredFiles) {
      assert.ok(
        packedPaths.has(requiredFile),
        `${definition.name} deve incluir ${requiredFile}`
      );
    }

    assert.ok(
      [...packedPaths].every(
        (path) => !path.includes("/src/") && !path.includes("/test-fixtures/") &&
          !/\.(?:test|spec)\.(?:[jt]sx?|d\.ts)(?:\.map)?$/.test(path)
      ),
      `${definition.name} nao deve publicar fontes ou testes`
    );

    tarballs.push(join(tempDirectory, filename));
  }

  const stylesDirectory = join(root, "packages/ui/dist");
  const [tokens, reset, components, aggregate, kanban] = await Promise.all([
    readFile(join(stylesDirectory, "tokens.css"), "utf8"),
    readFile(join(stylesDirectory, "reset.css"), "utf8"),
    readFile(join(stylesDirectory, "components.css"), "utf8"),
    readFile(join(stylesDirectory, "uiux-base.css"), "utf8"),
    readFile(join(stylesDirectory, "kanban.css"), "utf8")
  ]);

  assert.match(tokens, /:root/);
  assert.match(tokens, /\[data-ui-theme="dark"\]/);
  assert.doesNotMatch(tokens, /\*::before/);
  assert.match(reset, /prefers-reduced-motion/);
  assert.doesNotMatch(reset, /:root/);
  assert.match(components, /ui-status-dot/);
  assert.match(components, /@keyframes ui-dialog-enter/);
  assert.match(aggregate, /ui-status-dot/);
  assert.match(aggregate, /prefers-reduced-motion/);
  assert.match(aggregate, /--ui-surface-canvas/);
  for (const base of [tokens, reset, components, aggregate]) assertKanbanRules(base, false);
  assertKanbanRules(kanban, true);

  for (const [reactVersion, types] of [
    ["18.3.1", ["@types/react@18.3.31", "@types/react-dom@18.3.7"]],
    ["19.3.0", ["@types/react@19.2.0", "@types/react-dom@19.2.0"]]
  ]) {
    await createConsumer(join(tempDirectory, `react-${reactVersion}-root`), tarballs, { reactVersion, types });
    await createConsumer(join(tempDirectory, `react-${reactVersion}-kanban`), tarballs, { reactVersion, types, kanbanPeers });
  }

  process.stdout.write(
    "package-check: CSS, tarballs, React 18/19, ESM e TypeScript validados\n"
  );
} finally {
  await rm(tempDirectory, {
    force: true,
    maxRetries: 5,
    recursive: true,
    retryDelay: 200
  });
}

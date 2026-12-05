import assert from "node:assert/strict";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import process from "node:process";
import { spawnSync } from "node:child_process";
import ts from "typescript";
import { anonymousNpmEnvironment, assertPackagedPaths, loadConsumerTarballs, parseConsumerInput } from "./package-consumer-input.mjs";
import { parseNpmPack, tarExecutable } from "./package-npm-pack.mjs";

const root = resolve(import.meta.dirname, "..");
const approvedDirectory = parseConsumerInput(process.argv.slice(2));
const optionalPeers = ["@dnd-kit/core", "@dnd-kit/sortable", "@dnd-kit/utilities"];
const excludedMediaDependencies = ["next", "three", "@react-three/fiber", "gsap", "lenis", "remotion"];
const kanbanRules = [
  /\.ui-kanban-board\b/,
  /\.ui-sortable-list\b/,
  // Max width of a Kanban column, authored as a utility in the optional source tree.
  /width:\s*min\(17rem,\s*(?:calc\()?100vw\s*-\s*5rem/
];
const mediaRules = [/\.ui-media-viewer\b/, /\.ui-progressive-video\b/, /touch-action:\s*pan-y\s+pinch-zoom/];
const boardExample = 'createElement(Kanban, { columns: [{ id: "lane", label: "Fila", cards: [{ id: "card" }] }], renderCard: (card) => card.id, onMove() {} })';
const listExample = 'createElement(SortableList, { items: [{ id: "item" }], renderItem: (item) => item.id, onReorder() {} })';
const mediaFixture = [
  'const dimensions = { width: 64, height: 36 };',
  'const items = [{ id: "poster", src: "/poster.svg", alt: "Cena de amostra", dimensions }];',
  'const viewerProps = { items, index: 0, onIndexChange() {} };',
  'const video = { src: "/preview.mp4", poster: "/poster.svg", label: "Vídeo de amostra", dimensions, preview: true };'
];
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
      "dist/kanban.css",
      "dist/media.js",
      "dist/media/index.d.ts",
      "dist/media.css"
    ]
  }
];

function run(command, args, cwd = root) {
  const npmExecutable = process.env.npm_execpath;
  const executable = command === "npm" && npmExecutable ? process.execPath : command;
  const executableArgs = command === "npm" && npmExecutable ? [npmExecutable, ...args] : args;
  const result = spawnSync(executable, executableArgs, {
    cwd,
    env: cwd === root ? process.env : anonymousNpmEnvironment(process.env, cwd),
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

function assertStyleRules(css, rules, expected) {
  for (const rule of rules) {
    if (expected) assert.match(css, rule);
    else assert.doesNotMatch(css, rule);
  }
}

async function assertRootMediaIsolation(directory, declarations) {
  const pending = [join(directory, declarations ? "index.d.ts" : "index.js")];
  const visited = new Set();
  while (pending.length) {
    const file = pending.pop();
    if (visited.has(file)) continue;
    visited.add(file);
    const entry = relative(directory, file).replaceAll("\\", "/");
    assert.doesNotMatch(entry, /^media(?:[/.]|$)/, `Raiz inclui ${entry}`);
    const source = await readFile(file, "utf8");
    assert.doesNotMatch(source, /\b(?:MediaViewer|ProgressiveVideo|ui-media-viewer|ui-progressive-video)\b/, entry);
    for (const { fileName } of ts.preProcessFile(source, true, true).importedFiles) {
      assert.doesNotMatch(fileName, /^uiux-base\/media(?:[/.]|$)/, entry);
      if (!fileName.startsWith(".")) continue;
      const target = declarations ? fileName.replace(/(?:\.d\.ts|\.js)?$/, ".d.ts") : fileName;
      pending.push(resolve(dirname(file), target));
    }
  }
}

async function verifyConsumerBuild(directory, feature) {
  const entries = {
    root: [
      'import { Button, DashboardShell } from "uiux-base";',
      'const example = createElement(DashboardShell, null, createElement(Button, null, "Usar kit"));'
    ],
    kanban: [
      'import { Kanban, SortableList } from "uiux-base/kanban";',
      'import "uiux-base/kanban.css";',
      `const example = createElement("main", null, ${boardExample}, ${listExample});`
    ],
    media: [
      'import { MediaViewer, ProgressiveVideo } from "uiux-base/media";',
      'import "uiux-base/media.css";',
      ...mediaFixture,
      'const example = createElement("main", null, createElement(MediaViewer, viewerProps), createElement(ProgressiveVideo, video));'
    ]
  };
  await Promise.all([
    writeFile(join(directory, "index.html"), '<!doctype html><html lang="pt-BR"><head><title>Smoke uiux-base</title></head><body><div id="app"></div><script type="module" src="/main.mjs"></script></body></html>'),
    writeFile(join(directory, "main.mjs"), [
      'import "uiux-base/styles.css";',
      'import { createElement } from "react";',
      'import { createRoot } from "react-dom/client";',
      ...entries[feature],
      'createRoot(document.getElementById("app")).render(example);'
    ].join("\n"))
  ]);
  const outDir = `dist-${feature}`;
  run(process.execPath, [join(root, "node_modules/vite/bin/vite.js"), "build", "--outDir", outDir], directory);
  const assets = join(directory, outDir, "assets");
  const files = (await readdir(assets)).filter((file) => file.endsWith(".css"));
  const css = (await Promise.all(files.map((file) => readFile(join(assets, file), "utf8")))).join("\n");
  assert.match(css, /ui-status-dot/);
  assertStyleRules(css, kanbanRules, feature === "kanban");
  assertStyleRules(css, mediaRules, feature === "media");
}

async function verifyInstalledMedia(directory) {
  await writeFile(join(directory, "media.mjs"), [
    'import assert from "node:assert/strict";',
    'import { createRequire } from "node:module";',
    'import { act, createElement, createRef } from "react";',
    'import { renderToString } from "react-dom/server";',
    'import { MediaFrame } from "uiux-base";',
    'import { MediaViewer, ProgressiveVideo } from "uiux-base/media";',
    `const { JSDOM } = createRequire(${JSON.stringify(join(root, "package.json"))})("jsdom");`,
    ...mediaFixture,
    'let rendererProps;',
    'const renderImage = (props, item) => {',
    '  rendererProps = props;',
    '  return createElement("img", { ...props, "data-renderer": item.id });',
    '};',
    'const frameRef = createRef();',
    'const scene = createElement("main", null,',
    '  createElement(MediaFrame, { src: items[0].src, alt: "Imagem do core", dimensions, ref: frameRef, "data-core-frame": "" }),',
    '  createElement(MediaViewer, { ...viewerProps, renderImage }),',
    '  createElement(ProgressiveVideo, video)',
    ');',
    'assert.equal(typeof globalThis.window, "undefined");',
    'const markup = renderToString(scene);',
    'assert.ok(!markup.includes(video.src), "O vídeo não deve ser requisitado pelo SSR");',
    'assert.equal(frameRef.current, null);',
    'assert.equal(rendererProps.alt, items[0].alt);',
    'assert.equal(rendererProps.src, items[0].src);',
    'assert.equal(rendererProps.width, dimensions.width);',
    'assert.equal(rendererProps.height, dimensions.height);',
    'const dom = new JSDOM("<div id=app>" + markup + "</div>", { url: "https://example.invalid" });',
    'const { window } = dom;',
    'const { document } = window;',
    'Object.assign(globalThis, { window, document, IS_REACT_ACT_ENVIRONMENT: true });',
    'const viewer = document.querySelector(".ui-media-viewer");',
    'const player = document.querySelector(".ui-progressive-video");',
    'const element = player.querySelector("video");',
    'const frame = document.querySelector("[data-core-frame]");',
    'assert.ok(frame);',
    'assert.equal(viewer.querySelector("[data-renderer=poster]").alt, items[0].alt);',
    'assert.equal(element.getAttribute("poster"), video.poster);',
    'assert.equal(element.getAttribute("width"), String(dimensions.width));',
    'assert.equal(element.getAttribute("height"), String(dimensions.height));',
    'assert.equal(element.getAttribute("preload"), "none");',
    'assert.equal(element.hasAttribute("src") || Boolean(element.querySelector("source")), false);',
    'assert.ok(player.querySelector("button"), "O poster SSR deve oferecer uma ação");',
    'const { hydrateRoot } = await import("react-dom/client");',
    'const errors = [];',
    'let mounted;',
    'await act(async () => {',
    '  mounted = hydrateRoot(document.getElementById("app"), scene, { onRecoverableError: (error) => errors.push(error) });',
    '});',
    'assert.deepEqual(errors, []);',
    'assert.equal(frameRef.current, frame);',
    'assert.equal(document.querySelector(".ui-progressive-video video"), element);',
    'assert.equal(element.hasAttribute("src"), false);',
    'await act(async () => { mounted.unmount(); });',
    'assert.equal(frameRef.current, null);',
    'window.close();'
  ].join("\n"));
  run(process.execPath, ["media.mjs"], directory);
}

async function createConsumer(directory, tarballs, { reactVersion, types, kanbanPeers = [] }) {
  const withKanban = kanbanPeers.length > 0;
  await mkdir(directory, { recursive: true });
  await Promise.all([".anonymous-user.npmrc", ".anonymous-global.npmrc"].map(file => writeFile(join(directory, file), "")));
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
  for (const name of excludedMediaDependencies) assert.equal(installed.has(name), false, name);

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
      'assert.ok(kit.MediaFrame, "MediaFrame permanece no core");',
      'assert.ok(!("MediaViewer" in kit) && !("ProgressiveVideo" in kit), "Mídia opcional exposta na raiz");',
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
  await verifyInstalledMedia(directory);

  await writeFile(
    join(directory, "smoke.tsx"),
    [
      'import { Button, DashboardShell, MediaFrame, Sidebar, ThemeToggle, type MediaFrameImageProps, type NavigationItem, type SidebarGroup } from "uiux-base";',
      'import { createRef } from "react";',
      'import { MediaViewer, ProgressiveVideo } from "uiux-base/media";',
      '// @ts-expect-error O módulo raiz não exporta componentes opcionais.',
      'import { Kanban as RootKanban } from "uiux-base";',
      '// @ts-expect-error O módulo raiz não exporta o viewer opcional.',
      'import { MediaViewer as RootMediaViewer } from "uiux-base";',
      '// @ts-expect-error O módulo raiz não exporta o player opcional.',
      'import { ProgressiveVideo as RootProgressiveVideo } from "uiux-base";',
      ...(withKanban ? [
        'import type { ComponentProps } from "react";',
        'import { Kanban, SortableList } from "uiux-base/kanban";',
        'declare const board: ComponentProps<typeof Kanban>;',
        'declare const list: ComponentProps<typeof SortableList>;',
        'export const Optional = () => <><Kanban {...board} /><SortableList {...list} /></>;'
      ] : []),
      'const items: NavigationItem[] = [{ id: "home", href: "/", isCurrent: false, label: "Home" }];',
      'const groups: SidebarGroup[] = [{ label: "Inicio", items }];',
      'const dimensions = { width: 64, height: 36 };',
      'const poster = { id: "poster", src: "/poster.svg", alt: "Cena de amostra", dimensions };',
      'const frameRef = createRef<HTMLDivElement>();',
      'const renderImage = (props: MediaFrameImageProps) => <img {...props} />;',
      'export const MediaSmoke = () => (<>',
      '  <MediaFrame {...poster} ref={frameRef} renderImage={renderImage} />',
      '  <MediaViewer items={[poster]} index={0} onIndexChange={() => {}} renderImage={(props, item) => <img {...props} data-key={item.id} />} />',
      '  <ProgressiveVideo src="/preview.mp4" poster={poster.src} label="Vídeo de amostra" dimensions={dimensions} />',
      '</>);',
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
  await verifyConsumerBuild(directory, withKanban ? "kanban" : "root");
  await verifyConsumerBuild(directory, "media");
  process.stdout.write(`package-consumer React ${reactVersion} ${withKanban ? "com Kanban" : "sem peers opcionais"}: npm ls, ESM, SSR/hydration, TS, Vite e CSS ok\n`);
}

const tempDirectory = await mkdtemp(join(tmpdir(), "uiux-base-package-"));

try {
  const tarballs = [];
  const kanbanPeers = [];
  const approved = approvedDirectory ? await loadConsumerTarballs(approvedDirectory, await Promise.all(
    packageDefinitions.map(async ({ name, directory }) => ({
      name, version: JSON.parse(await readFile(join(root, directory, "package.json"), "utf8")).version
    }))
  )) : undefined;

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
      assert.deepEqual(manifest.exports?.["./media"], {
        types: "./dist/media/index.d.ts",
        import: "./dist/media.js"
      }, "uiux-base deve expor mídia pelo subpath opt-in");
      assert.equal(manifest.exports?.["./media.css"], "./dist/media.css");
      assert.ok(manifest.sideEffects?.includes("**/*.css"));
      assert.deepEqual(Object.keys(manifest.peerDependencies ?? {}).sort(), [...optionalPeers, "react", "react-dom"].sort());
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

    let selectedPath;
    let packedPaths;
    if (approved) {
      const selected = approved.find(item => item.name === definition.name);
      selectedPath = join(tempDirectory, `approved-${selected.file}`);
      await writeFile(selectedPath, selected.content);
      const entries = run(tarExecutable, ["-tzf", selectedPath]).trim().split(/\r?\n/);
      assert.ok(entries.every(path => path.startsWith("package/")), "Archive deve ter prefixo package/");
      packedPaths = entries.map(path => path.slice("package/".length)).filter(Boolean);
      const { gitHead: sourceCommit, ...packedManifest } = JSON.parse(run(tarExecutable, ["-xOf", selectedPath, "package/package.json"]));
      assert.match(sourceCommit ?? "", /^[0-9a-f]{40}$/);
      assert.deepEqual(packedManifest, manifest, "Manifesto do tgz aprovado diverge do candidato");
      process.stdout.write(`approved-consumer-input ${selected.name}@${selected.version} sha512:${selected.sha512}\n`);
    } else {
      const output = run("npm", ["pack", join(root, definition.directory), "--pack-destination", tempDirectory, "--json"]);
      const { filename, files } = parseNpmPack(output);
      packedPaths = files.map(file => file.path);
      selectedPath = join(tempDirectory, filename);
    }
    assertPackagedPaths(packedPaths, [...definition.requiredFiles, "package.json", "README.md", "LICENSE"]);
    tarballs.push(selectedPath);
  }

  const stylesDirectory = join(root, "packages/ui/dist");
  const [tokens, reset, components, aggregate, kanban, media] = await Promise.all([
    readFile(join(stylesDirectory, "tokens.css"), "utf8"),
    readFile(join(stylesDirectory, "reset.css"), "utf8"),
    readFile(join(stylesDirectory, "components.css"), "utf8"),
    readFile(join(stylesDirectory, "uiux-base.css"), "utf8"),
    readFile(join(stylesDirectory, "kanban.css"), "utf8"),
    readFile(join(stylesDirectory, "media.css"), "utf8")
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
  for (const base of [tokens, reset, components, aggregate]) {
    assertStyleRules(base, kanbanRules, false);
    assertStyleRules(base, mediaRules, false);
  }
  assertStyleRules(kanban, kanbanRules, true);
  assertStyleRules(kanban, mediaRules, false);
  assertStyleRules(media, mediaRules, true);
  assertStyleRules(media, kanbanRules, false);
  for (const optional of [kanban, media]) {
    // Lazy CSS cannot override core/host responsive utilities or theme defaults.
    // Direct declarations in a layer outrank its sublayers regardless of load order.
    assert.match(optional, /@layer utilities\.uiux-optional\s*\{/);
    assert.match(optional, /@layer theme\.uiux-optional\s*\{/);
    assert.doesNotMatch(optional, /@layer (?:utilities|theme)\s*\{/);
  }
  await Promise.all([
    assertRootMediaIsolation(stylesDirectory, false),
    assertRootMediaIsolation(stylesDirectory, true)
  ]);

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

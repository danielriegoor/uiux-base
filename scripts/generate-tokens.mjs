import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import process from "node:process";

const root = resolve(import.meta.dirname, "..");
const sourcePath = resolve(root, "packages/ui/src/tokens/theme.json");
const typescriptPath = resolve(root, "packages/ui/src/tokens/theme.generated.ts");
const cssPath = resolve(root, "packages/ui/src/styles/tokens.css");
const checkOnly = process.argv.includes("--check");

const { component: componentTokens, ...themeTokens } = JSON.parse(await readFile(sourcePath, "utf8"));

function kebabCase(value) {
  return value.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
}

function flattenTokens(value, path = []) {
  return Object.entries(value).flatMap(([key, child]) => {
    const nextPath = [...path, kebabCase(key)];

    if (typeof child === "string") {
      return [[`--ui-${nextPath.join("-")}`, child]];
    }

    return flattenTokens(child, nextPath);
  });
}

function renderVariables(entries) {
  return entries.map(([name, value]) => `  ${name}: ${value};`).join("\n");
}

const sharedVariables = renderVariables(flattenTokens(themeTokens.shared));
const lightVariables = renderVariables(flattenTokens(themeTokens.light));
const darkVariables = renderVariables(flattenTokens(themeTokens.dark));
const legacyVariables = renderVariables(flattenTokens(componentTokens.legacy, ["legacy"]));
// Resolve the host utility color on the shadowed element, where Tailwind sets it.
const legacyShadowRules = Object.entries(componentTokens.legacy.shadow).flatMap(([name, shadow]) => {
  const role = kebabCase(name);
  const value = shadow.replaceAll(/rgb\([^)]+\)/g, (color) => "var(--tw-shadow-color, " + color + ")");
  return [
    ":where(.ui-elevation-" + role + ") {",
    renderVariables([["--ui-legacy-shadow-" + role + "-local", value]]),
    "}",
    ""
  ];
});
const modernEntries = flattenTokens(componentTokens.modern);
const resetModern = renderVariables(modernEntries.map(([name]) => [name, "initial"]));
const densityRules = Object.entries(componentTokens.density).flatMap(([name, density]) => [
  `[data-ui-density="${name}"] {`,
  renderVariables(flattenTokens(density)),
  "}",
  ""
]);

const generatedCss = [
  "/* Gerado por scripts/generate-tokens.mjs. Nao edite manualmente. */",
  ":root {",
  sharedVariables,
  legacyVariables,
  lightVariables,
  "  color-scheme: light;",
  "}",
  "",
  '[data-ui-theme="dark"],',
  ".dark {",
  darkVariables,
  "  color-scheme: dark;",
  "}",
  "",
  '[data-ui-scope][data-ui-theme="light"] {',
  lightVariables,
  "  color-scheme: light;",
  "}",
  "",
  '[data-ui-preset="legacy"] {',
  resetModern,
  "}",
  "",
  '[data-ui-preset="modern"] {',
  renderVariables(modernEntries),
  "}",
  "",
  ...densityRules,
  ...legacyShadowRules,
  "[data-ui-scope] {",
  "  font-family: var(--ui-font-family, inherit);",
  "  font-size: var(--ui-font-size, inherit);",
  "  line-height: var(--ui-font-line-height, inherit);",
  "}",
  ""
].join("\n");

const generatedTypescript = [
  "// Gerado por scripts/generate-tokens.mjs. Nao edite manualmente.",
  `export const themeTokens = ${JSON.stringify(themeTokens, null, 2)} as const;`,
  "",
  "export type ThemeTokens = typeof themeTokens;",
  "",
  `export const componentTokens = ${JSON.stringify(componentTokens, null, 2)} as const;`,
  "",
  "export type ComponentTokens = typeof componentTokens;",
  ""
].join("\n");

async function assertGeneratedFile(path, expected) {
  const actual = await readFile(path, "utf8");
  assert.equal(
    actual.replaceAll("\r\n", "\n"),
    expected,
    `${path} esta fora de sincronia com theme.json`
  );
}

if (checkOnly) {
  await Promise.all([
    assertGeneratedFile(cssPath, generatedCss),
    assertGeneratedFile(typescriptPath, generatedTypescript)
  ]);
  process.stdout.write("tokens-check: CSS e TypeScript sincronizados\n");
} else {
  await Promise.all([
    writeFile(cssPath, generatedCss),
    writeFile(typescriptPath, generatedTypescript)
  ]);
  process.stdout.write("tokens-generate: CSS e TypeScript atualizados\n");
}

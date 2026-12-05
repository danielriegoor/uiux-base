// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as root from "uiux-base";
import * as appKit from "uiux-base-app-kit";
import * as kanban from "uiux-base/kanban";
import * as media from "uiux-base/media";
import { capabilities, recipeLinks } from "./capabilities";

const modules = { "uiux-base": root, "uiux-base-app-kit": appKit, "uiux-base/kanban": kanban, "uiux-base/media": media };
const manifest = JSON.parse(readFileSync(new URL("../../../../packages/ui/package.json", import.meta.url), "utf8"));
const appSource = readFileSync(new URL("../App.tsx", import.meta.url), "utf8");
const routes = new Set([...appSource.matchAll(/\bpath="([^"]+)"/g)].map((match) => match[1]));

describe("catálogo de capacidades distribuídas", () => {
  it("anuncia somente exports reais e cobre o inventário runtime inteiro", () => {
    const available = capabilities.filter(({ status }) => status === "available");
    expect(available.length).toBeGreaterThan(0);
    for (const item of available) {
      const api = modules[item.module as keyof typeof modules];
      expect(api, item.module).toBeDefined();
      for (const name of item.exports) expect(api, `${item.id}: ${name}`).toHaveProperty(name);
    }
    for (const [path, api] of Object.entries(modules)) {
      const names = available.filter((item) => item.module === path || (path === "uiux-base" && item.module === "uiux-base-app-kit")).flatMap((item) => item.exports);
      expect([...new Set(names)].sort(), path).toEqual(Object.keys(api).sort());
    }
  });

  it("mapeia os seis exports CSS sem impor o agregado e os separados juntos", () => {
    const styles = [...new Set(capabilities.flatMap(({ css }) => css))].map((path) => `./${path.slice("uiux-base/".length)}`).sort();
    expect(styles).toEqual(Object.keys(manifest.exports).filter((path) => path.endsWith(".css")).sort());
    for (const path of styles) expect(manifest.exports[path]).toEqual(expect.any(String));
  });

  it("mantém receitas sem fingir API publicada e não anuncia experimentos inexistentes", () => {
    expect(capabilities.filter(({ status }) => status === "experimental")).toHaveLength(0);
    const recipes = capabilities.filter(({ status }) => status === "recipe");
    expect(recipes.length).toBeGreaterThan(0);
    for (const recipe of recipes) expect(recipe.exports).toEqual([]);
    expect(recipeLinks.map(({ href }) => href).sort()).toEqual([
      "/recipes/commercial", "/recipes/editorial", "/recipes/operational", "/recipes/technology"
    ]);
  });

  it("oferece critérios de escolha, contratos e exemplos que têm rota real", () => {
    for (const item of capabilities) {
      for (const value of [item.title, item.summary, item.when, item.avoid, item.contracts, item.accessibility, item.loading, item.docsHref]) expect(value.trim()).not.toBe("");
      expect(routes.has(item.exampleHref), item.exampleHref).toBe(true);
    }
    for (const { href } of recipeLinks) expect(routes.has(href), href).toBe(true);
  });
});

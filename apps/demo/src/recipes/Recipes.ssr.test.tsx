// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { expect, it } from "vitest";
import { CommercialRecipe } from "./CommercialRecipe";
import { EditorialRecipe } from "./EditorialRecipe";
import { OperationalRecipe } from "./OperationalRecipe";
import { TechnologyRecipe } from "./TechnologyRecipe";

it.each([
  { path: "operational", Recipe: OperationalRecipe, title: "Fila de revisão", detail: "Resumo inicial" },
  { path: "commercial", Recipe: CommercialRecipe, title: "Escolha de serviço", detail: "Revisão pontual" },
  { path: "editorial", Recipe: EditorialRecipe, title: "Guia de amostras", detail: "Critérios de leitura" },
  { path: "technology", Recipe: TechnologyRecipe, title: "Integração por etapas", detail: "Nome do recurso" }
])("entrega conteúdo essencial de $path no servidor", ({ path, Recipe, title, detail }) => {
  const html = renderToStaticMarkup(<StaticRouter location={`/recipes/${path}`}><Recipe /></StaticRouter>);
  expect(html).toContain(title);
  expect(html).toContain(detail);
});

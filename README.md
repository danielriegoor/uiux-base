# uiux-base

Base publica e reutilizavel de UI/UX para apps React 18/19 + Vite. O pacote entrega
componentes acessiveis, tokens visuais, estados de interface e um app shell
responsivo sem carregar dominio, backend ou contratos de API.

Consulte o [catálogo e as quatro receitas](docs/catalog-and-recipes.md), o
[guia de seleção pelo Codex](docs/codex-selection.md) e a
[receita Next opt-in](docs/next-consumer.md). Composição e comportamento são
independentes da marca; cada projeto importa somente as capacidades necessárias.

## Instalar em outro projeto

```bash
npm install uiux-base
```

Importe o CSS uma vez no bootstrap do app:

```tsx
import "uiux-base/styles.css";
```

Depois use o barrel publico:

```tsx
import { Button, DashboardShell, EmptyState, Sidebar } from "uiux-base";
```

O pacote `uiux-base-app-kit` e instalado de forma transitiva. O app consumidor
nao precisa instala-lo diretamente.

Para controle fino do CSS, substitua o import completo por entradas opt-in:

```tsx
import "uiux-base/tokens.css";
import "uiux-base/reset.css"; // opcional: reset global e reduced motion
import "uiux-base/components.css";
```

`styles.css` continua sendo o caminho recomendado no MVP e agrega as tres
camadas na ordem correta.

Em apps Tailwind 4 que definem a propria paleta na camada `base`, importe
`tokens.css` com `@import "uiux-base/tokens.css" layer(base);` antes dos seus
overrides. Importe `components.css` para usar as classes ja compiladas. Aplique
`data-ui-theme` em `document.documentElement` para que dialogos, menus e outros
portais montados no `body` recebam o mesmo tema do app. `ThemeToggle` recebe o
tema atual e chama `onThemeChange` com o proximo valor.

`DashboardShell` usa rolagem da pagina por padrao. Use `layout="workspace"`
para ocupar a largura e altura da janela, com rolagem no `main`. `Sidebar`
aceita uma lista simples em `items` ou secoes nomeadas em `groups`. Para
integrar um roteador, forneca os links pelo `renderLink`; o drawer mobile
fecha depois que o link trata o clique.

## Capacidades modulares

- primitives acessiveis baseadas em Radix UI;
- formularios, feedback, KPI, status e tabela generica;
- shell responsivo com sidebar desktop e drawer mobile;
- tokens CSS com tema claro e escuro via `[data-ui-theme="dark"]` ou `.dark`;
- React 18 e 19 como peers validados; React Router somente nos apps de exemplo;
- Vitest, jsdom e Testing Library para testes comportamentais;
- pacote ESM com tipos TypeScript e CSS compilado.

ThemeScope, preset moderno, cards compostos, MediaFrame, campos, overlays e seis
composições de página são aditivos. A entrada root preserva os defaults legados.
Kanban e mídia usam entradas e CSS próprios:

```tsx
import { Kanban } from "uiux-base/kanban";
import "uiux-base/kanban.css";
// Instale os peers dnd-kit somente se usar Kanban/SortableList.

import { MediaViewer, ProgressiveVideo } from "uiux-base/media";
import "uiux-base/media.css";
```

Não agregue essas entradas ao bootstrap se a tarefa não as utiliza. Formulários
RHF/Zod, cache Query e Next são receitas do consumidor, sem dependências novas
obrigatórias no core. Tema, dados e regras do produto pertencem ao app.

Ficam fora do pacote: backend, auth real, billing, cliente HTTP, repository
pattern, espelhos de DTO, Zod por padrao e graficos. Esses itens pertencem ao
produto consumidor e so devem ser adicionados quando houver uma fronteira real.

## Arquitetura recomendada no app consumidor

```text
src/
  pages/        # entradas de rota e orquestracao
  features/     # UI, hooks e helpers de um fluxo
  components/   # componentes compartilhados do produto
  services/     # integracao HTTP pertencente ao produto
  styles/       # CSS Modules locais e overrides de tokens
  test/         # setup compartilhado
```

Paginas orquestram; features concentram comportamento do dominio; componentes
compartilhados nao chamam APIs. CSS Modules ficam locais e os tokens globais
vem do pacote.

## Desenvolvimento deste repo

Requisitos do desenvolvimento deste monorepo: Node.js 24.15+ e npm 12.2.3.
As ferramentas de release/verificação ficam na raiz privada; não são dependências
dos dois pacotes React distribuídos.

```bash
npm ci
npm run check
npm run dev --workspace starter
npm run dev --workspace demo
```

O gate `npm run check` executa lint, sincronismo dos tokens, build, typecheck,
testes comportamentais e axe-core, build dos apps, `publint`, Are the Types
Wrong e smokes dos tarballs em consumidores React 18 e React 19.

Durante o desenvolvimento incremental, instale os hooks locais e consulte a
seleção de validações antes de executar:

```bash
npm run hooks:install
npm run check:impact -- --plan
npm run check:impact
```

O planner registra diff, candidato, motivos e testes afetados. Os hooks validam
o índice no commit e os commits enviados no push. Markdown verifica links;
política, dependências, build e impacto desconhecido ampliam o gate. A release
continua exigindo `npm run release:check -- v0.3.0` no candidato dessa versão.
Não substitua hooks preexistentes nem use `--no-verify` para obter aprovação.

Mudancas publicas usam Changesets:

```bash
npm run changeset
npm run version:packages
```

A publicacao ocorre pelo workflow `publish.yml` ao publicar uma GitHub Release.
Os dois packages usam trusted publishing OIDC, sem token npm persistente, e
geram provenance automaticamente.
O [procedimento da release](docs/release.md) vincula a publicação aos tarballs
aprovados do CI e descreve readback e recuperação. O atalho privado incondicional
`publish:packages` foi retirado; use esse procedimento.

## Estrutura

```text
apps/starter        app pequeno para iniciar um produto
apps/demo           vitrine tecnica dos componentes
packages/ui         pacote npm publico uiux-base
packages/app-kit    dependencia npm publica e transitiva
packages/config     convencoes internas do monorepo
docs                uso, arquitetura, QA e decisoes
```

Veja [docs/template-usage.md](docs/template-usage.md) para adocao e
[docs/conventions.md](docs/conventions.md) para as fronteiras arquiteturais.

## Versão 0.3.0

Os dez slices da [trilha modular](docs/prds/0010-uiux-base-0-3/000-mapa-execucao.md)
foram implementados e validados. `uiux-base` e `uiux-base-app-kit` estão publicados
como `latest@0.3.0`, com provenance e instalação anônima verificadas em React 18/19.

```bash
npm install uiux-base@0.3.0
```

Use o [guia de seleção](docs/codex-selection.md) e o
[catálogo de capacidades e receitas](docs/catalog-and-recipes.md) para importar
somente o que cada projeto precisa. Marca, conteúdo, dados e APIs pertencem ao
consumidor. Consulte as [provas e limites da publicação](docs/prds/0010-uiux-base-0-3/evidencia-010.md)
e a [release v0.3.0](https://github.com/danielriegoor/uiux-base/releases/tag/v0.3.0).

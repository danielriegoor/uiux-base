# Matriz de QA

## Viewports obrigatorios

| Viewport | Criterio |
| --- | --- |
| 375px | drawer acessivel, sem overflow horizontal |
| 768px | conteudo e formularios sem corte |
| 1024px | transicao para sidebar desktop |
| 1440px | largura de leitura e densidade equilibradas |

## Comportamentos

| Checagem | Criterio |
| --- | --- |
| Navegacao mobile | abre por botao nomeado, prende foco e fecha por botao/Escape/link |
| Skip link | aparece no foco e leva ao conteudo principal |
| Foco | visivel em links, botoes, campos, tabs, dialogs e menus |
| Touch | controles principais com alvo minimo de 44px |
| Estados | loading usa status; erro e bloqueio usam alert quando aplicavel |
| Tabela | overflow permanece contido; busca e paginacao funcionam por teclado |
| Temas | tokens claros e escuros mantem leitura e estados distinguiveis |
| Motion | `prefers-reduced-motion` reduz animacoes e transicoes |
| Neutralidade | sem dominio, dados reais, backend, segredo ou endpoint privado |

## Gates automatizados

| Comando | Prova |
| --- | --- |
| `npm run lint` | padroes estaticos sem warnings |
| `npm run tokens:check` | CSS e TypeScript sincronizados com `theme.json` |
| `npm run typecheck` | tipos de todos os workspaces |
| `npm run test:workspaces` | comportamento React, helpers e dois smokes axe-core |
| `npm run build` | packages e apps compilam |
| `npm run check:package` | CSS/tarballs e consumidores React 18/19 limpos |
| `npm run lint:packages` | metadados e exports aprovados pelo publint |
| `npm run check:types` | tipos ESM aprovados pelo Are the Types Wrong |
| `npm run test:package-input` | identidade/digest dos tarballs aprovados para consumidores |
| `npm run test:release` | fixtures sem publicação real do gate/recovery |
| `npm run check` | gate completo local e de CI |

## Registro da versão 0.2.0

- Em 2026-11-06, starter e demo compilados passaram no Chrome a 375, 768, 1024
  e 1440 px sem overflow horizontal nem erros no console.
- Drawer mobile com nome, descrição e foco restaurado por Escape. Link de
  React Router troca de rota sem recarregar. Redimensionar para desktop
  fecha o drawer e move o foco para o `main`.
- A navegação rola de forma independente no desktop. O shell em modo
  `workspace` mantém a rolagem no `main`.
- Modal centralizado desde o primeiro quadro, com rolagem para conteúdo
  longo e sem animação em movimento reduzido. `Select` aninhado fecha e
  permite reabrir o `Dialog`. Portais seguem o tema aplicado ao `html`.
- A suíte local passou com 45 testes em 17 arquivos, incluindo dois smokes
  axe-core. Os tarballs foram validados em React 18 e React 19.
- Tailwind CSS e o plugin Vite usam `4.3.5`. A auditoria sem dependências de
  desenvolvimento encontrou zero alertas. A auditoria completa não encontrou
  alertas altos ou críticos após as atualizações do lockfile. Os alertas
  moderados restantes partem do `minimatch` usado pelas ferramentas de lint.

Validacao local, CI do PR, publicacao npm e instalacao pelo registry continuam
sendo provas distintas.

## Registro da versão 0.3.0

Os dez slices estão concluídos, com evidências próprias no
[ledger](prds/0010-uiux-base-0-3/checkpoints-implementacao.md). O gate final da
009 e o readback npm da 010 foram comprovados separadamente. A
[evidência 010](prds/0010-uiux-base-0-3/evidencia-010.md) identifica M, artefato,
assinaturas, attempts e consumo público. Em cada alteração incremental, hooks/planner selecionam impacto;
política, dependências, build e release usam o gate integral.

Compatibilidade: fixture escrita contra o `.d.ts` da 0.2.0 publicada, instalada
fora do monorepo em React18.3.1/19.3.0, passou em TS strict/skipLibCheckfalse,
ESM/SSR e DOM com refs, callbacks, controlled/uncontrolled e children. Nenhum
símbolo histórico removido: root runtime83→110, app-kit13→15. Aliases antigos de
tokens mantêm valores e quatro caminhos CSS permanecem. A fixture foi repetida
nos tarballs locais versionados0.3.0, incluindo DOM/SSR/tipos. Next0.3.0 também
passou build/strict/SSR/hydration e fallback/retry. Os 154 arquivos dist do
artefato aprovado de M são idênticos aos usados nessas provas. O CI validou seus
tarballs antes do upload; o registry entregou os mesmos bytes após a publicação.
Instalação anônima por nome/versão passou em React18.3.1 e19.3.0, com/sem peers
Kanban: npm ls, ESM, SSR/hydration, tipos estritos, Vite e CSS. Os locks apontam
para URLs públicas com SRI aprovado e ambos os manifestos instalados têm gitHead=M.

Grafo/rede e browser dos módulos: root sem opcionais; Forms somente RHF/Zod,
State somente Query, Kanban somente DnD, Media sem motor externo. Quatro receitas
lazy preservam comportamento entre marcas; CSS opcional em subcamadas preserva
sidebar/main/topbar após navegação e múltiplas folhas carregadas. SSR real e
hidratação Next foram verificados com next/image/fallback/retry externos ao core.

Limite herdado: Escape durante montagem de popup Radix aninhado pode fechar
também o diálogo; reproduzido na0.2.0 com as mesmas dependências e documentado na
[evidência003](prds/0010-uiux-base-0-3/evidencia-003.md). Não é anunciado como
corrigido pela0.3.0. Gestos CDP e JSDOM não substituem ensaio em hardware físico.

Audit atualizado após remediação compatível da009: completo e `--omit=dev` com
zero findings. cross-spawn7.1.2, Router7.18.7, eslint10.16/typescript-eslint8.74 e
minimatch11.0.10 resolveram os12 findings anteriores sem override de major nos
consumidores. Sigstore5.0.1/TUF5.0.2 são devDeps privadas para verificação da
release. Fonte desse resultado: JSONs npm audit e árvore atual no TEMP da sessão,
não o resumo parcial de instalação de um workspace.

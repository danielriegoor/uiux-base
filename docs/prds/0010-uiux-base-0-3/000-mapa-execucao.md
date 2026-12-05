# uiux-base 0.3.0 — mapa de execução

Data: 2026-12-04. Estado: **completed**, dez slices e publicação 0.3.0 comprovados.
Destino: `danielriegoor/uiux-base`, branch canônica `main`.
Base: `bfa3c5aca50a2e87ba18384a5101dd0d88eb2254`, release `v0.2.0`.
Branch deste planejamento: `codex/uiux-0-3-plan`.

## Decisão e objetivo

Evoluir a biblioteca em um catálogo modular de capacidades e receitas para apps
operacionais, landing pages, catálogos e experiências de mídia. Composição,
comportamento e identidade são eixos independentes: nicho não determina estética.
O consumidor escolhe os módulos; marca, conteúdo, dados e negócio permanecem nele.
A versão alvo é **0.3.0**, não 3.0.0. Versões só mudam na preparação da release.

A nova recriação/refactor da RiegosDev na LP Store está fora das fontes adotáveis,
exemplos, consumidores de validação e pré-requisitos desta trilha. Ela será um
consumidor futuro e poderá originar outro ciclo de aprendizado depois. Blender/3D
é apenas hipótese experimental futura: sem assets, modelos, renderer ou motor
obrigatório na 0.3.0. Não esperar o encerramento de outros chats para executar.

## Arquitetura decidida

Preservar os dois packages públicos e a direção atual:

```text
uiux-base (packages/ui) -> uiux-base-app-kit (packages/app-kit) -> React/Radix
apps de exemplo -> API pública e adapters pertencentes ao exemplo
```

- `ui` mantém primitives, tokens e composições visuais, incluindo composições
  que precisem de primitives. O root continua reexportando a API histórica.
- `app-kit` mantém shell, hooks, estados e controladores genéricos; não importa
  `ui`, nem por `import type`. Preservar exports diretos existentes do app-kit.
- Nenhum terceiro package público é necessário nesta trilha. Evitar ciclo ou
  inversão de dependências para obter reutilização visual.
- `/kanban` e `/media` serão entradas opt-in do `uiux-base`. Não reexportá-las no
  root. Seus JS, tipos, estilos e externalização terão testes de pacote real.
- Peers opcionais são declarados por package, não por subpath. dnd-kit pertence
  somente aos imports da entrada Kanban; não tornar RHF, Query, Zod, Zustand,
  Zundo, Next, Motion, Three ou Remotion dependências obrigatórias do core.
- Preservar `styles.css`, `tokens.css`, `components.css` e `reset.css` compilados;
  o consumidor não precisa escanear o `src` do pacote no Tailwind.
  Adicionar `kanban.css` e `media.css` opt-in; o CSS base não agrega estilos dos
  módulos opcionais. Segmentar o scan/build, não apenas separar o import JS.
- Sem provider/configuração, manter aparência e API da 0.2.0. Tokens funcionais
  efetivos e preset moderno são aditivos/opt-in. Corrigir defeitos observáveis
  com testes, mantendo documentadas as diferenças intencionais.
- Cliente HTTP, autorização, persistência e schemas externos ficam no consumidor.
  Guard visual não é controle de acesso. AbortSignal não desfaz efeito persistido.

## Ordem e prontidão

O mapa orienta a execução; não é uma PRD implementável. A matriz contém origem,
contrato, destino e prova por capacidade. Executar até a conclusão, uma fatia por
vez, com validação e checkpoint antes de avançar. O pedido de 04/12 autorizou
todos os slices, respeitando hooks e testes por impacto.

| PRD | Objetivo | Branch | Estado / gate |
| --- | --- | --- | --- |
| [001](001-correcoes-fundacao.md) | Async, campos, cancelamento e tendência | `codex/uiux-03-001-foundation` | completed; PR #12 integrada |
| [002](002-tokens-cards-e-escopo.md) | Tokens efetivos, Card e MediaFrame | `codex/uiux-03-002-tokens` | completed; PR #13 integrada |
| [003](003-formularios-e-overlays.md) | Campos, senha e overlays acessíveis | `codex/uiux-03-003-forms` | completed; PR #14 integrada |
| [004](004-operacao-e-colecoes.md) | Cabeçalhos, coleções, tabelas e navegação | `codex/uiux-03-004-collections` | completed; PR #15 integrada |
| [005](005-kanban-e-ordenacao.md) | Quadro, reordenação e entrada opcional | `codex/uiux-03-005-kanban` | completed; PR #16 integrada |
| [006](006-estado-e-contratos.md) | Receitas de estado, autosave e conflito | `codex/uiux-03-006-state` | completed; PR #17 integrada |
| [007](007-midia-e-gestos.md) | Viewer, swipe e política de mídia | `codex/uiux-03-007-media` | completed; PR #18 integrada |
| [008](008-catalogo-e-receitas.md) | Catálogo, seleção pelo Codex e exemplos | `codex/uiux-03-008-catalog` | completed; PR #19 integrada |
| [009](009-qa-e-preparo-release.md) | Compatibilidade, QA e candidato npm | `codex/uiux-03-009-release` | completed; PR #20 integrada, M/CI/artefato comprovados |
| [010](010-publicacao-npm.md) | Publicação autorizada e readback npm | `codex/uiux-03-010-publish` | completed; ambos npm 0.3.0, recovery e consumo público comprovados; registro neste checkpoint |

Os estados são atualizados a cada checkpoint. Concluir significa implementar,
validar, revisar, integrar e provar paridade; escrever uma PRD não a implementa.
O registro da 010 só é canônico após integrar seu checkpoint documental. A tag
`v0.3.0` permanece no M da 009; o commit documental posterior não altera o pacote.

## Padrão obrigatório de execução

1. Ler `AGENTS.md`, este mapa, [matriz](matriz-extracao.md), a PRD escolhida e
   docs de uso/convenções. Confirmar Git local/remoto e trabalhos preexistentes.
2. Executar uma fatia na branch declarada; não editar repositórios de origem.
   Fontes externas são leitura e proveniência, nunca dados/fixtures do pacote.
   Cada fatia tem um único owner escritor; revisão de código/contratos e revisão
   visual podem ser delegadas em leitura com escopo e aceite explícitos.
3. TDD real React/DOM: RED causal, implementação mínima, GREEN e suíte afetada.
   Usar Vitest/jsdom/Testing Library/jest-dom/user-event já adotados.
4. Validar tipos/build/exports conforme o risco. Rodar `npm run check:impact`,
   registrar diff, motivos e seleção; a instrução de 04/12 substitui a repetição
   automática do gate completo em cada slice. Mudanças de política/hooks/CI,
   dependências/build e impacto desconhecido são conservadoras. A 009 e o
   workflow de publicação mantêm o gate completo de release. Browser prova layout; jsdom não prova
   clipping, contraste, gesto físico ou dimensões. Registrar limites honestos.
5. Revisar diff, segredos, neutralidade, dependências e regressão dos consumidores.
   Usar skills pertinentes: neo-matrix-codigo, ui-ux-pro-max, vite,
   vercel-react-best-practices, code-reviewer e robson-media para mídia.
   Delegação só quando autorizada, com dono e escopo. Não exigir skill ausente.
6. No ciclo Git autorizado da fatia: commit, push, PR contra main, review do SHA
   exato, correções, checks, merge seguro do head revisado, fetch/prune e update
   fast-forward-only. Provar paridade e limpeza; excluir só branch própria integrada.
7. Preparar no próprio PR o estado pós-merge: PRD atual completed e próxima
   ready for execution quando todos os gates estiverem satisfeitos; caso contrário
   blocked com motivo. Se o PR não integrar, não alegar conclusão canônica.
   Exceção 010: publicar candidato M já integrado pela 009; somente após readback
   preparar e integrar o fechamento documental completed, sem alterar a tag/M.
8. Este documento não concede autorização externa por si só. Nesta sessão,
   Daniel autorizou executar todos os slices até a conclusão da 0.3.0, com
   checkpoints, testes por impacto e hooks. Manter o ciclo Git por slice e
   vincular a publicação 0.3.0 ao candidato M que passar os gates finais; não
   publicar outro alvo nem operar consumidores. Nunca ignorar hooks ou checks.

## Validação transversal

- React 18 e 19; StrictMode; tipos públicos; raiz e app-kit direto; fonte e dist.
- Tema neutro e duas marcas sintéticas; claro/escuro; scopes e portais isolados.
- 320x800, 390x844, 768, 1024 e 1440 px; 320x812 e 844x390 para quadro;
  breakpoint -1/+1; zoom 200% e reflow. Texto longo e CTA em duas linhas.
- Foco, Escape, retorno lógico, teclado, toque, scroll local, movimento reduzido,
  contraste medido e estado com texto; nenhum aceite só por screenshot ou axe.
- Import raiz em consumidor limpo sem peers opcionais; Kanban com peers em outro
  consumidor; Media sem motor externo. Bundles sem opcionais quando não usados.
- Instalação de tarballs fora do monorepo, CSS agregado/separado, sem reset
  duplicado ou scan obrigatório de fontes. Receita Next testa limite client/SSR.

## Git, npm e publicação

A CI atual verifica PR/main. `publish.yml` reage a GitHub Release publicada e
publica app-kit antes de ui por OIDC/provenance. Não há deploy de aplicação nesta
trilha. Git merge, tag, GitHub Release e npm são acontecimentos distintos.
**A autorização npm deve existir antes de publicar a GitHub Release**, que dispara
o envio ao registry. Não antecipar tag/release/publish nas PRDs 001–009.
Não mover tags nem sobrescrever versões. A 010 prevê recuperação de publicação
parcial e prova de instalação pelo registry, separada do workflow verde.
O SHA H revisado na PR pode diferir do SHA M integrado por squash: conferir
conteúdo e checks do M; autorização e tag usam M. Recovery precisa estar revisado
no workflow congelado antes da publicação; main posterior não altera esse workflow.

## Evidência e próxima ação

- [Matriz de extração](matriz-extracao.md)
- [Prompts 001–010](prompts-0-3-001-010.md)
- [Sessão de planejamento](sessao-planejamento-2026-12-04.md)
- Contexto vigente: [convenções](../../conventions.md),
  [uso](../../template-usage.md), [QA atual](../../qa-matrix.md),
  [PRD 0007](../0007-reset-mvp-npm.md), [PRD 0009](../0009-navegacao-e-tema.md).

Execução e provas por slice: [checkpoints](checkpoints-implementacao.md).
Publicação comprovada: [evidência 010](evidencia-010.md). Não há próxima fatia
pendente nesta trilha. A adoção no refactor excluído continua sendo outra tarefa.

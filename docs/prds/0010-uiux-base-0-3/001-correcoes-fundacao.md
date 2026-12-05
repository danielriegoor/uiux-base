# PRD 001 — Correções da fundação

Status: **completed** (estado pós-merge deste checkpoint). Implementação: concluída.
Branch: `codex/uiux-03-001-foundation`. Alvo: `main`. Versão planejada: `0.3.0`.

## Contexto e objetivo

Corrigir os defeitos confirmados e adicionar contratos sem quebrar consumidores.
A reprodução isolada encontrou useAsyncState em loading após resolução sob StrictMode;
FieldGroup não associa ajuda/erro, SubmitBar não expõe cancel e KpiCard aplica sucesso
a qualquer tendência.

## Gate de entrada

Planejamento revisado; baseline 0.2.0 preservada; nenhum pré-requisito runtime anterior.

## Escopo e requisitos

- Async por geração de operação/montagem: cleanup invalida a execução anterior;
  setup simétrico não pode reaceitar resposta do setup anterior. Cobrir run,
  reset, setData, overlap, rejeição, unmount e operação iniciada dentro de effect.
- FieldGroup preserva children ReactNode. API explícita de props/slot do control,
  sem clonar wrappers cegamente; mesclar aria-describedby existente, IDs de
  ajuda/erro, required e invalid sem apagar ARIA definido pelo consumidor.
- SubmitBar ganha onCancel e/ou slot; botão type=button. Para cancelLabel legado
  sem handler, preservar renderização e documentar depreciação/ausência de efeito
  próprio. Não inventar navegação nem tornar cancelamento um submit/reset.
- KpiCard aceita tone explícito, mantém default legado quando omitido e apresenta
  significado em texto. Nenhuma mudança global de tokens nesta fatia.

## Testes e critérios de aceite

RED causal para cada correção, incluindo StrictMode/auto-start/overlap e sucesso/
erro. Testar label/hint/error por acessibilidade, dois campos, wrapper composto,
ARIA prévia, cancel por teclado sem submit e tone da tendência. Rodar suítes
afetadas, tipos e npm run check:impact no candidato.
Aplicar a validação transversal e o fechamento Git do [mapa](000-mapa-execucao.md).
Aceite requer evidência do comportamento e dos requisitos, não apenas código.

## Riscos e fora do escopo

Uma flag de montagem simples pode reaceitar promise stale. Remover props ou
alterar children quebra consumidores. Cancel legado precisa de contrato explícito.
Fora: novos componentes, dependências, release e edição de origens.
Preservar outros chats, consumidores, dados, marcas e o refactor excluído.

## Fechamento e próxima PRD

Após integrar e comprovar, marcar esta PRD `completed` e a [002](002-tokens-cards-e-escopo.md)
`ready for execution` se os gates estiverem satisfeitos; caso contrário `blocked: <motivo>`.
Registrar commit/PR/checks/revisão/merge/paridade e limites. Consultar a
[matriz](matriz-extracao.md) e os [prompts](prompts-0-3-001-010.md).

## Evidência da execução

- RED causal antes da implementação; GREEN em 8 testes de async e 12 focais UI,
  tipos dos dois packages e lint focal.
- Proteção por impacto adicionada conforme pedido posterior de Daniel: hooks
  staged/pre-push, grafo de imports/reexports/avaliação e CI por diff real.
  Doze testes do planner, incluindo base inválida, flags do índice e hooks alheios.
- Commit de implementação `52d9523`; pre-commit instalado sem bypass executou
  gate completo por mudança de política: 58 testes React em 20 arquivos, 12 do
  planner, lint/tipos/builds/tarballs React18/19/publint/tipos ESM verdes.
- Nenhuma mudança visual estrutural nesta fatia; baseline 0.2.0 de 83 exports
  UI e 13 app-kit e propriedades computadas foi capturada para a 002.
- Na revisão final, o marcador required legado ganhou teste causal de texto
  associado e voltou a preservar o label exato; 5 testes focais/axe, tipos e
  lint verdes. O hook seleciona o impacto deste ajuste sem repetir o bootstrap
  completo só por rotina; a CI da PR ainda valida a mudança inicial de política.
- CI/review/merge e paridade devem estar comprovados na PR antes de este estado
  tornar-se canônico em main. Versões continuam 0.2.0 até a 009.

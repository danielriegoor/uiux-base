# Evidência 006 — estado e contratos

Estado: código e validação local concluídos; hooks, CI, merge e paridade permanecem
obrigatórios para o checkpoint canônico. Não inferir integração antes dessas provas.

## Entrada e ownership

Base main996906d90ab4ceeac746b05bbef3927544a3ae19 da005, PR16 e CI
PR47478028595/main47478283105 verdes, árvore equivalente ao head revisado.
Branch006 limpa antes de iniciar; projetos de origem/refactor não são gates.
Neo: adapters/hooks/reducer e testes. Robson: apresentadores e testes/browser.
Root: navegação, divisão de build, documentação e fechamento Git. Revisão
adversarial independente inclui cancelamento, CAS, replay e resultado incerto.
Critério adicional explicitado durante a implementação: trocar A→B→A não apaga
V2 editado durante saveV1, nem mistura histórico. O ACK pode chegar enquanto A
está desmontado; a sessão conserva draft/histórico e tentativa por chave.

## Dependências e build

Query5.108.4 adicionada somente ao demo; lock acrescenta react-query/query-core.
Nenhuma dependência nova no ui/app-kit, nenhum endpoint ou SDK de produto.
Não foi necessário adicionar Zustand/Zundo para o histórico de conteúdo.

RED causal do guard: Query era aceito no inicial e nas closures de formulário/
Kanban. Três casos falharam antes da correção. Guard e grupo vendor-query
corrigidos:5/5 verdes, com os dois casos anteriores preservados; lint focal verde.
RED da navegação reproduziu o link ausente antes de adicionar /patterns/state.
O GREEN focal da rota passou1/1 após criação dos módulos; os fluxos completos
do editor continuam pendentes enquanto o hook é implementado.

Preview de impacto selecionou full por manifesto do demo, lock e configuração
de chunks. Esse resultado é conservador por dependência/build, sem forçar
manualmente a suíte completa. O hook recalculará a seleção no candidato staged.
Logs em TEMP/uiux-006-{chunk-red,route-red,impact-preview}.

## Provas ainda necessárias

Promises controladas, cache e invalidação por chave, edição durante save,
serialização por recurso, CAS/ledger, timeout/reconciliação, histórico,
browser/rede e fechamento de hooks/review/CI/paridade. A instalação reportou
dois advisories high no workspace; a revisão/correção de dependências permanece
no gate009, antes de qualquer publicação, sem executar npm audit fix às cegas.
Audit integral posterior:12 findings (1critical/2high/9moderate) nas cadeias
preexistentes de tooling/Router; detalhes/fontes no PRD009 e TEMP/uiux-006-audit.json.

Guia de decisões: [estado e contratos](../../state-and-contracts.md).

## Progresso focal, ainda preliminar

Inbox2/2: A→B→A com IDs iguais/resposta antiga que ignora AbortSignal e
refresh/escopo de marcação. Types do demo verdes nesse ponto. Chrome fonte
7/7 layout/Inbox em320/375/768/1024/1440, claro/escuro, foco/teclado e duas
marcas sintéticas. As leituras de dados são em memória, sem fetch/XHR de backend;
isso não significa ausência de download dos módulos JavaScript.
Essa passagem não encerra QA do editor: o hook ainda era stub; repetir somente
os fluxos/estados afetados depois da implementação, sem alegar sucesso do stub.

## Avanço de revisão e UX

O presenter funcional passou7/7, incluindo RED do checkbox de autosave
desmarcado que antes ativava o default do hook e emitia1 gravação indevida.
Correção explícita false no presenter e defaultfalse no hook: autosave opt-in.
Browser fonte posterior10/10: A→B→A com V2, B independente, 320px e CTA
multilinha de conflito, readback incerto sem nova escrita, validação ARIA e
falha com draft preservado. Contrastes medidos: Inbox claro9.33/dark11.80,
status dark14.26, marcas sintéticas5.10/8.50. Sem pageerrors ou fetch/XHR de dados.
Zoom nativo200% passou: viewport CSS1440x900→720x450, DPR1→2, mesma janela,
sem overflowX e foco no título após readback. Captura320 de conflito revisada
também pelo root, texto/CTA dentro da largura disponível.

Revisão achou mais uma recuperação necessária: readError na reentrada com
draft retido bloqueava save sem retry visível. Acrescentar retryRead que conserva
draft e detecta409 se revisão mudou; manter reload como descarte explícito.
Reexecutar somente o novo fluxo/foco afetado antes do freeze final.

## Freeze final e build compilado

Core23/23 em4 arquivos, UI7/7 +novo retry1/1; types/lint focais verdes.
REDs adicionais: pendências A/B perdiam status de A; autosave omitido gravava1;
retryRead não saía de error. GREENs conservam chave, bloqueiam duplicata,
desligam autosave por padrão e levam retry à mesma revisão dirty ou409 na nova.
Readback após remontagem mantém V2 e apenas1 apply. Revisão independente final
sem bloqueadores, incluindo clone antes do await e ledger antes do fault/CAS.

RetryRead Chrome375 com falha sintética: rascunho e foco preservados, revisão
avança só no save explícito. É cenário injetado local, sem erro real de provider.
Não foi necessário repetir layouts sem impacto após esse ajuste.

Build real e grafo de módulos PASS. Rede do preview6423 em três contextos frios
PASS: inicial sem Query/RHF/Zod/DnD, cada rota carrega só seu Lab/vendor opcional.
Rota de estado acrescentou StateLab24350B/gzip7479B e vendor-query35729B/gzip10432B.
São chunks incrementais desta compilação, não o peso total do app; index inicial
81908B/gzip19402B, além dos vendors compartilhados listados no JSON. Sem teto
arbitrário. Artefatos006-chunks/006-preview.mjs/json em TEMP/uiux-03-checkpoints.
Servidores de fonte/preview próprios encerrados antes dos hooks.

Selecionar full nos hooks por dependência/build, registrar resultados do staged,
review do head exato, CI e equivalência do squash antes de liberar007.

## Checkpoint e ajuste final de feedback

Primeiro head6ac8dd79e7d573b294c01a1d2da9f3110eb15bac: hooks completos de
commit/push verdes (174 React e19planner, builds, quatro consumidores, publint,
ATTW ESM/bundler). PR[#17](https://github.com/danielriegoor/uiux-base/pull/17),
CI47481582141 verde. Medidas de chunks acima correspondem ao runtime desse head;
o candidato completo será medido novamente na009.

Antes do merge, a última revisão confirmou um defeito de copy ao remontar
consulta/replay pendente: estado local era perdido e o texto dizia salvando.
Dois REDs de hook e dois de UI reproduziram o caso com Promises controladas.
pendingActivity agora vive na sessão por chave, separada de command.kind e
do histórico; reading informa leitura/revalidação. Não muda payload, intenção,
lock ou revisão. GREEN:16 testes focais do editor e10 do presenter; demais
casos anteriores preservados, total core25. Revisão independente sem bloqueador.

Preview do delta selecionou impact: lint/tipos/build do demo e dependências,
13 arquivos de teste do demo, sem repetir testes de workspaces não afetados.
Sem nova dependência, mudança de build ou override do seletor. Hooks vão validar
o candidato staged e o range do push. Layout não mudou; os novos testes verificam
texto e ciclo de montagem, preservando as provas anteriores de foco/geometria.

## Integração canônica

Head final0566c7c852ac1d0d746ef19ae4455e431659b5af: hooks impact63/13 de
commit/push verdes; CI47482503718 verify verde. Squash main
a0cb95d95fa91e14595d92ffff94cb16ce6983bd na PR17, árvore igual ao head revisado.
Checkout limpo e branch própria local/remota removida após prova. Main
CI47482724870 success. 007 liberada sem mutação de consumidores/projetos de origem.

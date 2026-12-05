# Checkpoint 005 — Kanban e ordenação opcionais

Execução em 05/12/2026, autorização da trilha em 04/12.
Base f33ad42537d9146e886e6ec5bc7516c474eb61eb, PR #15; CI main verde.
Branch codex/uiux-03-005-kanban. Versões ainda 0.2.0 até a 009.

## Contratos e RED/GREEN

Kanban controlado, uma intenção por movimento válido; SortableList em rascunho
até Confirmar. No-op, fora/recorte/disabled e cancelamento não persistem.
SSR sem document/avisos, hosts explícitos ou do scope, ghost inert/aria-hidden,
alça com distância8 e touch-action restrito. Índice final considera a retirada
da origem. Labels/estados não trazem domínio ou integração de produto.

Core: 18 focais verdes, tipos/lint/diff verdes e build isolado. REDs causais
cobriram fonte/destino inválidos, perda de foco com controle desabilitado, alvo
DOM fora do recorte, drop no vazio da própria coluna e Escape no modal.
onDraggingChange faz a ponte opt-in com onEscapeKeyDown do consumidor; nenhum
registry/lock paralelo nem dependência de dnd-kit no Dialog do core.

Teclado rápido teve RED real em Chrome e teste focal: ghost se movia, mas over
ficava atrasado e perdia a intenção. Destino síncrono revalidado contra props
atuais corrigiu uma/duas setas seguidas de soltar, inclusive em lista. Reset de
gesto e alvo que se torna disabled também são testados. Tab cancela; instruções
e coordenadas lógicas pulam destinos bloqueados. Três focais do Lab e dois do
guard de chunks verdes; API pública mantém os opcionais fora da raiz.

## Pacote realmente instalado

RED inicial: ./kanban ausente do manifest. Multi-entry emite index.js e
kanban.js, d.ts próprios e kanban.css; quatro CSS legados preservados.
Root scan exclui o módulo, optional scan é explícito. Experimento causal:
remover exclusão fazia a utility de largura da lane vazar para CSS base;
com exclusão ela fica apenas no opcional. Não depende de scan no consumidor.

check:package passou quatro consumidores fora do monorepo: React18.3.1 e19.3.0,
cada um root sem peers e /kanban com peers. npm ls, ESM, TS strict sem
skipLibCheck, build Vite e CSS verificados. Root importou sem DnD; import
opcional sem peers falhou por ausência de @dnd-kit, conforme o contrato. Com
peers, os dois componentes renderizaram SSR. ATTW ESM/bundler e publint verdes.
Essas provas de desenvolvimento serão repetidas no candidato pelos hooks.

## Fonte e navegador

Chrome headless em6418, dois passes de10/10: mouse, teclado sem espera entre
seta e soltar, toque CDP (pan no corpo e drag na alça), comandos/pending/aceite/
rejeição, foco lógico e Escape no modal. Ghost das marcas A/B fora do recorte,
fundos e raios próprios (17/25px), sem foco ou leitura duplicada.

Seis viewports em workspace e modal: 320x812,375x812,768x1024,844x390,
1024x768,1440x900. Scroll horizontal local e vertical por coluna; último cartão
inteiro acessível com ambos os eixos no máximo, documento sem overflow X.
No landscape, espaço útil Y workspace/modal144/170px: cartão126px cabe inteiro.
O Lab retirou chrome redundante e o main usa padding8px apenas nessa rota.
Contraste da legenda: neutro4.70:1, A corrigida de4.41 para5.10:1 no token
sintético do Lab, B6.62:1. Nenhum token de marca foi incorporado ao core.

## Build compilado e carregamento

RED do grafo real: vendor genérico fazia FormsLab carregar dnd-kit. Grupos
vendor-forms/vendor-dnd e guard privado do build do demo corrigem o caso. Dois
testes recusam mistura e preload inicial. Grafo final e rede em6423 confirmam
que inicial/formulário/Kanban têm closures separadas. No preview compilado,
seta→soltar rápido move e restaura foco. O driver aguarda fontes/layout antes de
iniciar o gesto, sem espera entre seta e drop. Sondagens anteriores de startup
ficam preservadas; papel visível sozinho não prova que o layout está assentado.

Artefatos no temp uiux-03-checkpoints: robson-005-kanban-browser*.json,
robson-005-kanban-layout-extenso, capturas A/B; 005-chunks-red/005-chunks.json,
005-preview*.json e drivers. Source, preview compilado, tarball e registry são
provas separadas. Sem dispositivo físico; zoom nativo/transversal final na009.
Uso e integração modal: [Kanban](../../kanban.md).

## Gate de checkpoint

check:impact deve selecionar full por manifests/lock, multi-entry e scripts de
pacote/build. Não é repetição arbitrária: esses limites exigem pacote e suites
integrais. Registrar resultado do candidato, review, CI e paridade antes do merge.

Primeiro commit fbfdfac: hook full verde, incluindo quatro consumidores reais,
80 testes UI e12 do planner, demais workspaces/builds/tipos/publint/ATTW.
Antes do push, a revisão independente encontrou P2: mesmo IDs/ordem, bloquear
origem/destino após criar draft ainda permitia confirmar. RED reproduziu as duas
falhas; participantIds privado revalida todos os movimentos antes da confirmação.
21 focais verdes cobrem bloqueio, rascunho composto, reabilitação e equivalência
false/undefined. Payload público não mudou.

O planner era seguro mas conservador para /kanban: marcava subpath desconhecido
e acionaria full em toda mudança futura. RED/GREEN acrescentou resolução via
exports.types estático do manifesto do candidato, somente para fonte única
existente. O grafo real agora alcança ordering/KanbanLab/App sem omitir consumidor;
subpath inválido, wildcard, traversal, externo ou fonte ausente continua full.
19 testes do planner e lint verdes. O novo checkpoint deve executar full porque
a própria política mudou; isso preserva o gate e permite impacto real depois.

O primeiro push foi recusado pelo hook: 15 timeouts de 5000ms no demo sob
concorrência de processos na máquina, enquanto UI83 e planner19 passaram.
O limite de workers do Vitest passa a2 por workspace para evitar saturação:
nenhum timeout, assertion, arquivo selecionado ou cobertura foi reduzido.
O log original permanece em TEMP/uiux-005-push.log. O candidato com essa
configuração deve passar novamente pelos hooks normais antes de ser enviado.

Com dois workers, demo22/24 passou. O teste do Lab revelou dependência do
relógio real: a simulação650ms podia remover o status pending entre busca e
assertion. Os testes passam a controlar esse timer e preservar todas as
verificações de pending, decisão, payload, rollback e foco. O runtime mantém
a simulação; o teste deixa de competir com a velocidade da máquina.
Focal final3/3 verde, preservando userEvent fora do relógio da decisão; apenas
o change nativo/click da decisão usa fireEvent durante o avanço controlado.
Nenhuma mudança de runtime foi necessária. Log TEMP/uiux-005-lab-clock.log.

## Fechamento GitHub

PR [#16](https://github.com/danielriegoor/uiux-base/pull/16), head revisado
e5cfc765a3d8ecb6064406203ca7642bab4610c6. Hooks de commit e push completos
verdes:139 React+19planner, builds, quatro consumidores, publint e ATTW
ESM/bundler. CI PR47478028595 verify verde. Squash main
996906d90ab4ceeac746b05bbef3927544a3ae19; git diff entre a branch e main
sem diferenças. Checkout limpo, branch própria local/remota removida após prova;
branch preexistente alheia preservada. Main CI47478283105 acompanhada na006.
Main CI47478283105 concluiu success na006, no mesmo M.

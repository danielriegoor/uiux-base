# Evidência 007 — mídia e gestos

Estado: implementação e QA locais concluídos; hooks, CI, merge e paridade são
obrigatórios para o checkpoint canônico. Não inferir integração antes das provas.
Base006 M a0cb95d95fa91e14595d92ffff94cb16ce6983bd, PR17/CI final e main
verdes, paridade comprovada e branch própria limpa/removida antes da007.

## Ownership e fronteiras

Neo: packages/ui/src/media (exceto wrapper bundle), API e testes.
Robson: MediaLab/fixtures/testes/browser. Validação: subpath, CSS/build e
consumidores. Root: App/nav, guard de chunks, compatibilidade root, docs/Git.
MediaFrame permanece core; novos componentes só em /media, sem novos peers/motor.
Nenhum asset ou código do novo refactor é fonte/gate.

## RED/GREEN inicial

Guard não reconhecia runtime de mídia no inicial/formulário nem Query na rota
de mídia. Dois casos novos RED, depois7/7 GREEN com os cinco antigos preservados.
O MediaFrame compartilhado continua permitido no core. RED da navegação foi
reproduzido antes da rota lazy /patterns/media, cujo título é Mídia progressiva.
GREEN da rota1/1 passou após gerar o dist do novo subpath.

Fixtures originais do demo: MP4 H.264/AAC320x180,4.5s,25396B, tom330Hz mono48kHz
discreto; quatro WebP474–1138B. FFmpeg6.1.1 user-local já existente, sem instalação.
Decode integral e inspeção visual realizados por Robson; comandos/metadados
mantidos em TEMP, sem copiar vídeo de marca ou projeto de origem.

## Critérios acompanhados

Gestos/limites/rotação, microtasks e StrictMode, policy de preview, play real/falha/
stale, grupo, SSR/hydration e quatro consumidores18/19; CSS base sem opcionais.
Browser em larguras e identidades sintéticas, pan/pinch/reduced/SaveData, rede
inicial e autorizada, foco e grupo independente. Build/grafo/rede compilados,
hooks/review/CI/merge/paridade antes de liberar008.

## Core e revisão temporal

Core passou21/21, TypeScript UI e lint focais. RED inicial do scaffold e casos
causais de residual na origem e foco após auto-stop foram corrigidos.
Revisão sênior adicional (GPT-6.2 Astra, esforço alto) encontrou quatro P2:
callback inline reiniciava timer, IO usava primeira entrada obsoleta de batch,
segundo dedo fora do viewport passava e troca src/group perdia foco da prévia.
Cinco REDs (src/group parametrizado) comprovaram as causas; GREEN após correções.
Callback de rotação vem de ref comprometido, IO usa última entrada do alvo,
captura passiva só durante gesto invalida segundo dedo externo, ref detach
restaura foco apenas quando o controle removido era o ativo. Teste adicional
comprova teardown após cancel/unmount e nenhum listener de captura no idle.
Astra rechecagem somente leitura encerrou sem bloqueadores. Guards de A→B no
mesmo vídeo mantêm geração/identidade, sem pausar B por conclusão antiga de A.

## Empacotamento real

RED export ausente no check:package e RED de CSS: retirar apenas a exclusão
de source faz a regra de pan/pinch entrar no base. Exclusão atual e media.css
isolado GREEN. Build UI único executado pelo root, exit0, sem concorrência.
media.js12940B aproximados/gzip4510B e media.css1980B/gzip850B no relatório
do Vite (valores arredondados); nenhuma dependência/peer nova ou motor.

Quatro tarballs consumidores18.3.1/19.3.0, com/sem Kanban, GREEN: npm ls,
ESM, tipos sem skipLibCheck, SSR poster/dims/play sem src, hydration sem erro
recuperável, renderer/ref MediaFrame e Vite/CSS. Root JS/d.ts e CSS base/Kanban
sem mídia opcional; /media sem Kanban; sem motores/Next. ATTW Node16 ESM/Bundler
e publint verdes. Node10/CJS mantêm perfil ESM-only histórico, sem suporte novo.
Logs TEMP/uiux-007-{ui-build,check-package,check-types,publint}.log.

## Fonte e navegador

Demo3/3, types e lint verdes; SSR em ambiente Node e2 testes de interação.
Chrome fonte17/17, sem pageerrors:320/375/768/844x390/1024/1440, contain/cover,
marcas5.10/8.50:1, diálogo/foco e apenas um viewer ativo. Root revisou capturas
320/diálogoB. Limiares CDP47→fica,48/49→avança; pan96px e pinch scale1.072 sem
navegar. Segundo dedo externo e residual também têm prova DOM sintética.
Vídeo partiu de0 para1 request Range, dimensões iguais e currentTime avançou.
Tap mobile emulado reproduziu com muted=false e AAC decodificado. Grupo pausou
A ao iniciar B sem pausar o vídeo nativo independente. Próxima imagem teve1
prefetch com viewport elegível. Visibilidade/SaveData/falhas usaram sinais
controlados; não são hardware, rede móvel ou dispositivo físico.

Driver final usou contato80ms e500ms entre sequências de tap CDP. Sondagem
anterior entregou touchstart/end sem click nativo; ficou preservada e não prova
bloqueio da biblioteca. Unit cobre novo tap dentro da janela limpando residual;
browser isolado comprova play por toque. Não transformar espera do harness em
garantia de timing do produto. Metadados/capturas/drivers em TEMP/uiux-03-checkpoints,
incluindo007-media-fixtures com SHA e script original de geração.

## Compilado e fechamento

Build/grafo PASS e quatro contextos frios no preview6423 PASS: inicial sem
runtime de mídia/Query/RHF/DnD; cada rota baixa só seu Lab/vendor opcional.
Mídia compilada teve0 src inicial,0→1 requestMP4, áudio habilitado, reprodução
real e dimensões iguais. MediaLab16249B/gzip5866B; closure inicial8chunks,
506365B e soma gzip151973B. A soma não inclui CSS/imagens e não equivale a
medição de banda real; todos os chunks estão no JSON. Sem teto arbitrário.
007-chunks/007-preview.mjs/json preservados. Eyebrow técnico antigo PRD0005
foi substituído por Biblioteca modular. Servidores próprios encerrados.
Guia: [mídia e gestos](../../media-and-gestures.md).

O seletor deve ampliar por manifests/build/gates do pacote nesta fatia.
Registrar resultado do candidato staged, head revisado, CI e paridade do squash
antes de liberar008. Publicação permanece reservada à010 após candidato009.

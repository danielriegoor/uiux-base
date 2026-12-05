# Evidência 008 — catálogo e composição por tarefa

## Escopo e origem

Base main `f2da713f8b46b73e262b3853544391e600745f25`, PR #18 da 007.
CI main 47487305037 `success`, confirmada antes deste fechamento.
Nenhum projeto de origem, consumidor ativo ou refactor novo foi alterado.
Versões continuam 0.2.0 neste slice; o bump pertence à 009.

Seis composições core aditivas: Container, Section, SectionHeading, CardGrid,
FAQ e Stepper. Usam tokens e HTML sem motor adicional. CardGrid respeita altura
natural; FAQ usa details/summary; Stepper informa o passo atual, sem implementar
wizard ou navegação. Props e tipos públicos estão no barrel histórico.

Catálogo em `/catalog`: 14 grupos, 11 capacidades disponíveis e três receitas,
sem funcionalidade experimental anunciada. Metadados cobrem os 110 exports root
(incluindo 15 reexports app-kit), 15 app-kit diretos, duas APIs Kanban, três Media
e seis entradas CSS. Busca por nome/módulo/export e filtro por disponibilidade.
Cada item informa uso/limites, contratos, acessibilidade, deps/CSS e exemplo.
O exemplo editorial Vite da receita Next é identificado como analogia; a prova
Next real está fora do monorepo. Receitas não se apresentam como exports.

Quatro rotas lazy: operacional com fila, busca e Kanban; comercial com seleção,
resumo/confirmar/alterar, FAQ e passos; editorial com índice, leitura e viewer;
tecnológica com formulário e JSON local. Preset legado/moderno e identidade
neutra/A/B são independentes e não resetam a tarefa. A primeira tela segue app.

## RED/GREEN e distribuição

- Quatro testes causais das composições; novo teste do barrel falhou sem os seis
  exports e passou depois. UI build e tipos públicos verdes.
- Catálogo começou RED por módulo ausente e depois por rota ausente; quatro
  testes comparam exports reais/estilos e os exemplos com rotas efetivas.
- Cinco novas navegações começaram RED antes de adicionar rotas. Guards de
  chunks tiveram quatro REDs antes de admitir cada composição mínima.
- Receitas/catálogo/SSR Node: 11 testes; a tecnológica teve RED por módulo
  ausente antes da implementação. Focal final ampliado: 37 testes em sete files,
  TypeScript demo verde; dois usos inválidos de `exact` em RTL foram corrigidos
  com regex ancorada, preservando a intenção do teste.
- Chrome fonte: sete casos em 320, 375, 768, 844×390, 1024 e 1440; sem pageerrors.
  Quadro com X/Y, último cartão visível e foco após mover; filtro desabilita drag
  enquanto pesquisa, sem mutar a coleção original. FAQ por teclado, confirmação,
  índice e JSON local. Filtros do catálogo empilhados no mobile para texto caber.
  Contraste CTA A 5,10 e B 8,50. Estado preservado sob troca de aparência.
- Build Vite instrumentado: início e quatro labs anteriores continuam isolados.
  Catálogo/comercial/tecnológica sem opcionais; operacional só DnD; editorial só
  Media. Rede de cinco contextos frios do preview compilado confirmou o grafo,
  navegação e interações sem erro. Closure inicial: 512.460 bytes / soma gzip
  153.220 (oito chunks), contra 506.365 / 151.973 na 007; não confundir com o
  arquivo de entrada sozinho. Sem teto arbitrário ou promessa de bundle universal.

## Consumidor Next externo

App temporário sem alias/symlink/workspace, instalado dos dois tarballs reais:
Next 16.5.0, React/DOM 19.3.1, TS 6.0.3, Node 24.16.0. Build Turbopack e tipos
estritos (`skipLibCheck: false`) verdes. Nenhum peer adicional obrigatório para
essa receita Next; DnD é peer opcional da entrada Kanban, não foi instalado nela.
HTML com JS desligado contém as seis composições, FAQ nativo e passo atual.
CSS Media só no segmento de mídia; next/image HTTP 200 e dimensões 320×180;
hidratação e navegação sem erro, sem requests externos ou overflow.

Revisão encontrou perda de `onError`/`onLoad` no renderer escrito pelo consumidor.
RED com 503 controlado reproduziu ausência de fallback. O spread corrigido no
exemplo preserva handlers; GREEN exibiu fallback, retry HTTP 200, decode e foco
retornado ao viewport. Somente duas falhas 503 esperadas daquela URL interceptada
no console, zero erros inesperados. Build/tipos/SSR/hidratação repetidos verdes;
hashes dos tarballs iguais. O core não precisou conhecer Next.

## Rastreabilidade e limites

Revisão independente encontrou dois P2: fragmentos editoriais gerados com
useId mudavam no remount (RED causal, IDs públicos estáveis, GREEN) e o catálogo
chamava `container` à prop `portalContainer` do Content (texto corrigido).
Chrome confirmou remount e abertura direta da rota lazy com fragmento estável.

Essa checagem encontrou regressão adicional de cascata na distribuição: CSS
opcional repetia `.hidden`/`.flex-col` na mesma layer do core; ao chegar depois,
Media escondia sidebar desktop e reduzia main de 1024 para 256 px. RED observado
no build; correção nos dois imports opcionais para subcamadas de theme/utilities.
A/B independente em memória confirmou antes/depois: editorial sidebar 0→256,
main256→1024, galeria100→868; operacional topbar column→row; core preservado.
Nenhuma variante de breakpoint própria conflitante nos módulos atuais. O pacote
valida a camada compilada para impedir retorno a regras opcionais diretas.
Prioridade do host é intencional, inclusive para variantes que ele fornecer.
O fix é no CSS distribuído, sem workaround de layout no demo.

Preview final reconstruído: nove cenários em 375/768/1024/1440, editorial e
operacional, marcas A/B, sem pageerrors/overflow. Sidebar256 em desktop,
main768/1024, mobile375/768 com menu44. Viewer mantém frame16:9 e contain na
troca paisagem/retrato; swipe CDP49px e teclado. Quadro X/Y e último cartão
inteiro. Catálogo320 após carregar ambos CSS na mesma sessão preservou filtros
e busca288px. JSON `robson-008-preview-final.json` e captura final1440 em TEMP.
Hook do fix selecionou full por política de build: 235 testes de workspaces,
19 planner, quatro consumidores18/19, builds/tipos, publint e ATTW verdes.

Evidências locais em `%TEMP%/uiux-03-checkpoints`: `robson-008-browser.json` e
capturas, `008-chunks.json`, `008-preview.json`, `008-next-final-BuxD1k/evidence`
(HTML, screenshots, hashes, inventário, retry RED/GREEN). Logs focais em TEMP
`uiux-008-*`. Material técnico sintético, sem assets/marca/dados de clientes.

Direção e integração pelo chat principal; composições/tecnológica delegadas a
pleno GPT-6.2-sol/medium; Robson em GPT-6.2-sol/high; Next/distribuição em
GPT-6.2-sol/high; revisão independente sênior GPT-6.2-astra/high. Ownership
explícita e transferência da tecnológica antes de editar; nenhum build concorrente.

Não há API, persistência, telemetria, SDK Codex, adapter Next publicado ou motor
3D. SSR dos componentes/receitas e Next foi validado; o demo Vite é SPA e não
anuncia SSR de produção. Blender e refactor RiegosDev seguem fora da baseline.
Hooks/checks/review/CI e paridade do candidato são registrados no checkpoint Git.

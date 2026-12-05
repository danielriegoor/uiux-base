# Checkpoint 004 — coleções, tabela e navegação

Base `6168345ef8aa516226e20cf6616a9701404899fc`, PR #14, CI main verde.
Branch `codex/uiux-03-004-collections`. Nenhuma dependência nova.

## RED/GREEN e contratos

DataTable client preservado; manual controlado com stable ID, total/hasNext e
callback atômico. RED reproduziu dupla transformação da página remota, callbacks
de size/reset separados e perda de foco na ação inline durante refresh.
O cell type agora é estável e consulta o renderer atual em meta privada, sem
capturar callback antigo. Região de rolagem horizontal ganhou foco/teclado.
Page size atual aparece no select mesmo se estiver fora das opções default.

PageHeader com headingLevel1/2/3; CollectionToolbar controlado, sem Router ou
cliente HTTP. Sidebar opt-in com disclosure, drawer preservado e retorno de
foco ao recolher um grupo focado. O raio funcional mantém fallback legado.
UI10 focais +app-kit8 focais verdes, tipos/lint do core verdes. RED público por
ausência de PageHeader e GREEN4 de compatibilidade; DataTableProps client antigo
continua aceitando uso sem getRowId. Demo5 focais +tipos/lint verdes.

## Prova no navegador

Chrome em oito viewports sem overflow global ou pageerror. Em320px, região
interna286px com conteúdo720px; em568x320, região534px com conteúdo720px.
ArrowRight desloca o scroller, mantendo documento fixo. Filtros na URL e
Back/Forward restauram q/status/view. Filtro e pageSize na página2 produzem um
push e página zero. Disclosure/Escape/foco, Ctrl+clique abrindo outra aba e link
normal com Router/drawer foram verificados. Refresh preserva linha, total18 e
foco, anuncia aria-busy e aceita uma única simulação.

Probe temporário isolado com o pacote compilado: manual2/43, IDs estáveis,
ordem recebida apesar de filtro sem match e sort asc, página3/9 e size5 corrente
visível; cursor sem total inventado. Filtro/sort/size geram uma chamada com
página zero. Client5/17 filtra e ordena localmente. As asserções distinguem os
dois modos; ausência de HTTP não é descrita como API remota homologada.

Inbox sintético: loading/empty/error/pending, rascunho e resposta na conversa de
origem durante troca A/B. Nada é enviado a provider. Artefatos finais
`004-browser` e `004-table-probe` (drivers/JSON/PNGs) no temp
`uiux-03-checkpoints`; servidores temporários da comparação encerrados.

## Seleção por impacto

O planner selecionou modo impact, sem gate full: alterações em componentes,
barrels e consumidores. Testes de hooks independentes do app-kit, config e do
próprio planner não são selecionados. A API pública amplia aos consumidores;
lint/build/tipos/pacote acompanham os módulos realmente alcançados. Registrar
o resultado do hook e o SHA no ledger após execução, antes de integrar.

Runtime inicial a79a53c: hook impact verde, 92 testes em27 arquivos, lint,
builds/tipos/pacotes/publint/ATTW. A revisão seguinte reproduziu TS2312 ao
estender DataTableProps com uma interface antiga. Corrigido preservando o objeto
legado, ManualDataTableProps novo e overload manual primeiro/legado último.
GREEN de interface, ComponentProps, JSX/spread e contraexemplos manuais sem ID
ou total/hasNext; dez focais e tipos/lint verdes. O delta seleciona24 arquivos
por impacto, sem repetir hooks independentes. Hash SHA256 de JS UI/app-kit e CSS
UI igual antes/depois: as provas visuais continuam no mesmo runtime byte a byte.

Fix `cebc2f3`: hook impact verde, 85 testes em24 arquivos; lint, builds/tipos,
tarballs React18/19, publint e ATTW verdes. O candidato completo no push/CI
inclui também os oito testes impactados do app-kit, conforme o diff contra main.

Zoom nativo foi comprovado nos checkpoints002/003; a matriz final009 amplia as
novas composições antes de publicar. Sem teste em dispositivo físico ou backend.
Uso: [coleções e navegação](../../collections-and-navigation.md).

# Checkpoint 002 — temas e superfícies

Data de referência: 04/12/2026. Branch: `codex/uiux-03-002-tokens`.
Base integrada da 001: `217566548c1be7019ff177a48de17f0e3f25e743`, PR #12.

## Entrega

Papéis funcionais de raio, espaço, tamanho, tipografia, sombra, camada e motion
gerados de JSON; preset moderno e densidade opt-in; ThemeScope e host de portal
neutro no app-kit; Card composto e MediaFrame sem engine. Nenhum produto fonte
foi editado. O starter preserva sua primeira tela de aplicação.

`ThemeTokens`, `themeTokens`, `SpacingTokens`, `spacingTokens` e os 83 exports runtime
da 0.2.0 têm fixture derivada da versão publicada e atribuição tipada no teste.
Os novos papéis ficam em `ComponentTokens`/`componentTokens` para não exigir
chaves adicionais de consumidores antigos. Os aliases Portal brutos preservam
o contrato Radix. Uso e limites: [temas e superfícies](../../theme-and-surfaces.md).

## Provas

- RED/GREEN: token no controle, override `rounded-none`/`shadow-2xl`, semânticas
  Card, ratio/fit/renderer de mídia, APIs públicas, dois scopes, portals iniciais
  e aninhados, submenu e StrictMode. O demo tem RED/GREEN de alternância A duas
  vezes com B/global preservados, rascunho e foco mantidos no diálogo.
- Chrome real headless no demo: 320x800, 375x812, 390x844, 767/768/769x1024,
  1023/1024/1025x800, 1440x900 e 844x390. Claro/escuro sob html.dark, duas marcas,
  contain/cover, ratio 16:9, raios distintos, portal escopado, Escape e foco de
  retorno, sem overflow global nem pageerror. Texto/estado e botões >=4.5:1;
  bordas/ring >=3:1 nas duas marcas medidas; controles principais >=44px.
- Tarballs efetivamente instalados fora do monorepo em React 18: comparação de
  computed style contra `uiux-base@0.2.0` do registry. Button/Input/KpiCard/Dialog,
  claro/escuro, default/`--radius-md:20px`, CSS agregado e separado, oito casos
  com igualdade de raio, altura, fonte, padding, cor, borda, sombra e max-height.
  `rounded-none` continua 0px. O consumidor não usa Tailwind nem scan de src.
- Smoke SSR/hydration do pacote no React 18: hosts inicialmente vazios, diálogo
  defaultOpen hidratado no host, nenhum recoverable error, foco/restauração e
  limpeza de hosts/pointer-events após unmount. jsdom prova lifecycle, não layout.
- Revisão independente encontrou sombra arbitrária sem dica de tipo: `cn`
  confundia override de tamanho. Corrigido com `shadow-[shadow:...]` e teste.
  Submenu também passou a usar o host scoped; legado inline preservado.
- Cor customizada de sombra teve RED em 6 casos e GREEN em 15 medições Chrome
  com Tailwind real: geometrias legacy, red-500, red-500/50, shadow-2xl e token
  explícito preservados. Helpers gerados resolvem a cor no próprio elemento.
- Zoom nativo 100%→200% acionado na UI Chrome Settings, perfil descartável:
  janela externa fixa 1456x995, viewport 1440x900→720x450, DPR 1→2, CSS zoom e
  visualViewport.scale em 1. Marcas empilham sem overflow; teclado abre portais
  nos hosts e Escape devolve foco. JSON/script/PNGs `002-zoom-native-*` no temp.
- Hook pre-commit do runtime `99c6de1`: 79 testes React em 25 arquivos e 12 do
  planner; lint, tokens, tipos, builds, tarballs React18/19, publint e ATTW verdes.
  Repetição final da comparação registry após correção: oito casos verdes.

Scripts, screenshots e JSON brutos ficam no temp do usuário, em
`uiux-03-checkpoints`, sem adicionar artefatos binários ou fixtures de projeto ao
Git. O pacote não publica fixture de teste. As medições aguardam repetição se
o candidato mudar. Resultado final dos hooks/CI e SHA/PR ficam no ledger.

## Seleção por impacto e limites

`check:impact -- --plan` seleciona gate **full** porque o gerador de tokens e a
configuração de emissão de declarações alteram o build. Esse motivo é concreto;
a suite completa não é o padrão automático de cada fatia. Hooks locais e CI
avaliam o candidato efetivo. Gate final de release permanece obrigatório.

Este checkpoint não afirma teste em dispositivo físico. Os demais fluxos
serão ampliados no QA final transversal.
O host deve ficar fora de ancestrais com clipping/transform; um portal dentro
desses ancestrais não elimina seu recorte. Toaster permanece global.

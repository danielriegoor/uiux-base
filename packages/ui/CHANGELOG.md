# uiux-base

## 0.3.0

### Minor Changes

- 54c0eaa: Evolui a base neutra preservando API e aparência legadas da 0.2.0. Adiciona
  ThemeScope e preset moderno opt-in, tokens semânticos, cards compostos, MediaFrame,
  campos e retorno de foco acessíveis, coleções/tabela remota controlada, navegação
  e seis composições de página. Corrige estado assíncrono obsoleto e contratos de
  campos, cancelamento e tendências sem levar regras de negócio ao core.

  Oferece Kanban/ordenação e mídia/gestos em entradas e CSS opt-in. Peers DnD são
  opcionais; root não carrega esses módulos. CSS opcional respeita a precedência
  do core/host, inclusive em lazy loading. Receitas de estado, formulários, Next e
  quatro composições por tarefa ficam nos exemplos/consumidores, sem impor marca,
  cliente HTTP, cache, persistência ou motor visual à biblioteca.

### Patch Changes

- Updated dependencies [54c0eaa]
  - uiux-base-app-kit@0.3.0

## 0.2.0

### Minor Changes

- Adiciona navegação agrupada, sidebar com rolagem própria e shell de janela inteira. Corrige a navegação por roteador no drawer mobile e oferece descrição acessível. Inclui `ThemeToggle` controlado e diálogos com animação centralizada, movimento reduzido e rolagem para conteúdo longo.

### Patch Changes

- Updated dependencies
  - uiux-base-app-kit@0.2.0

## 0.1.1

### Patch Changes

- Corrige os indicadores semanticos do StatusBar e fortalece a distribuicao com tokens gerados de uma fonte unica, CSS segmentado, testes axe-core e validacao de consumidores React 18 e 19.
- Updated dependencies
  - uiux-base-app-kit@0.1.1

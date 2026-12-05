# uiux-base

## Contratos aditivos da fundação 0.3.0

No fluxo opt-in, aplique as props do field diretamente ao controle, inclusive
quando ele estiver dentro de outro componente:

```tsx
<FieldGroup
  label="Nome"
  hint="Nome público do registro"
  error={error}
  required
  renderControl={(getControlProps) => (
    <Input {...getControlProps({ "aria-describedby": "contexto" })} />
  )}
/>
```

O contrato mantém `children`/`htmlFor` legados e não clona wrappers. IDs de ajuda,
erro e descrições preexistentes são combinados. `SubmitBar` aceita `onCancel`
com botão que não submete; `cancelLabel` sem callback permanece legado e não
executa navegação/reset por conta própria. `KpiCard` aceita `trendTone` explícito
com significado em texto; omitido, preserva a apresentação anterior.

Pacote npm publico de UI/UX para React 18 e 19. Inclui primitives acessiveis,
componentes de feedback, formularios, data table e o app shell exportado pelo
`uiux-base-app-kit`.

```bash
npm install uiux-base
```

```tsx
import "uiux-base/styles.css";
import { Button, DashboardShell, KpiCard, StatusBadge } from "uiux-base";
```

O CSS e precompilado: o consumidor nao precisa apontar o Tailwind para o codigo
fonte do pacote. Para tema escuro, aplique `data-ui-theme="dark"` ou a classe
`dark` em um ancestral. Para incluir componentes em portais no `body`, aplique
o tema no `html`. Use `ThemeToggle` com `theme` e `onThemeChange` quando o app
precisar de um controle por teclado ou toque. Tokens `--ui-*` podem ser
sobrescritos pelo produto.

`styles.css` agrega tokens, reset e componentes. Para integracao avancada,
importe separadamente `tokens.css`, `reset.css` (opcional) e `components.css`.

Com Tailwind 4, `@import "uiux-base/tokens.css" layer(base);` permite que
overrides declarados depois na camada `base` definam a paleta do app.

O pacote nao contem regra de negocio, API, auth, billing, graficos ou schemas de
contrato. React e React DOM sao peer dependencies.

## Seleção modular

ThemeScope e preset moderno são opt-in; sem configuração, os defaults legados
permanecem. Cards compostos, Field/PasswordInput, CollectionToolbar, tabela
remota controlada e Container/Section/SectionHeading/CardGrid/FAQ/Stepper ficam
no core. A marca e os contratos de dados pertencem ao consumidor.

`uiux-base/kanban` + `uiux-base/kanban.css` oferecem Kanban/SortableList
controlados. Instale os peers `@dnd-kit/core`, `@dnd-kit/sortable` e
`@dnd-kit/utilities` somente para esse módulo. `uiux-base/media` +
`uiux-base/media.css` oferecem MediaViewer/ProgressiveVideo sem motor externo.
Não reexporte os módulos opcionais no bootstrap se o projeto não os utiliza.

O CSS opcional usa subcamadas de theme/utilities para manter a prioridade do
core/host mesmo com lazy loading. Os estilos base continuam necessários.
RHF/Zod, Query, Next e engines visuais não são requisitos do root.

Veja o [catálogo e receitas](https://github.com/danielriegoor/uiux-base/blob/main/docs/catalog-and-recipes.md),
o [guia Codex](https://github.com/danielriegoor/uiux-base/blob/main/docs/codex-selection.md)
e a [receita Next](https://github.com/danielriegoor/uiux-base/blob/main/docs/next-consumer.md).

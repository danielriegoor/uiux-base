# Temas, densidade e superfícies

`themeTokens` e `spacingTokens` preservam os valores e os tipos da 0.2.0. Os papéis
aditivos ficam em `componentTokens`; `theme.json` gera TS e CSS. Não editar os
arquivos gerados: `npm run tokens:generate` e `npm run tokens:check`.

Sem configuração, controles preservam o raio de 6px, superfícies/diálogos 8px
e altura principal 44px. `className` continua permitindo overrides como
`rounded-none` e `shadow-2xl`; o legado `--radius-md` continua funcionando.

```tsx
import { ThemeScope, Card, CardHeader, CardTitle, CardBody,
  CardFooter, MediaFrame, Button } from "uiux-base";
import "uiux-base/styles.css";

<ThemeScope theme="light" preset="modern" density="comfortable"
  style={{ "--ui-radius-surface": "18px", "--ui-accent-solid": "#065f46" }}>
  <Card>
    <CardHeader><CardTitle>Conteúdo do produto</CardTitle></CardHeader>
    <CardBody>
      <MediaFrame src="/poster.webp" alt="Descrição do conteúdo"
        dimensions={{ width: 1600, height: 900 }} ratio={16 / 9} fit="contain" />
    </CardBody>
    <CardFooter><Button>Continuar</Button></CardFooter>
  </Card>
</ThemeScope>
```

`modern` é opt-in. `compact` e `comfortable` controlam espaçamento e altura;
compacto mantém o alvo principal de 44px. As cores pertencem ao consumidor:
defina também hover, on-accent, borda, ring e estados, em claro e escuro.
O preset moderno tem borda de controle mais forte e placeholder por color-scheme;
sobrescreva `--ui-border-control`/`--ui-placeholder-control` na marca se necessário.

Os papéis `--ui-radius-control`, `surface`, `media`, `overlay`, `overlay-compact`,
`control-compact` e `pill` distinguem forma por função. `--ui-space-surface`,
`--ui-size-control`, `--ui-font-family`, `--ui-font-size`, `--ui-font-line-height`,
`--ui-shadow-surface`, `--ui-shadow-overlay`, `--ui-layer-overlay` e os
`--ui-motion-*` controlam os componentes correspondentes. O fallback legacy
permanece nos componentes; a escala pública histórica não muda de significado.

`Card` aceita article, section ou div; `CardLink` é uma superfície a/link e
`CardButton` é button/action. Não aninhe controles dentro de link/button. Use
Card + ações no footer quando houver vários controles. Altura acompanha conteúdo;
a grade do consumidor decide se os cards devem ter alturas iguais. Somente
`CardMedia`/`MediaFrame` recortam mídia; o Card não cria clipping de foco/overlay.
`contain` preserva a imagem inteira; `cover` admite corte e aceita `position`.
Dimensões intrínsecas positivas fornecem o ratio; ratio explícito prevalece e o
fallback é quadrado. `renderImage` permite adaptar um renderer do consumidor.

Cada ThemeScope tem seu host de portal. Dialog/Select/Dropdown/Tooltip usam esse
host sem remontar o conteúdo quando o tema muda; o tema global em html/.dark
continua funcionando fora dele. Mantenha o scope externo a containers com
overflow recortado ou transform; um host dentro de clipping não pode escapar
desse ancestral. `portalContainer` permite escolher outro host com os mesmos
tokens. Os aliases brutos DialogPortal/DropdownMenuPortal mantêm seu contrato
Radix: passe `container` ao compor manualmente. Toaster continua global; use a
configuração de tema/posição do consumidor. Scope visual não é isolamento de CSS
externo, autorização ou persistência de preferências.

Exemplo executável: demo `/components/themes`, com duas marcas sintéticas e
temas, densidade, mídia, diálogo e menu independentes. Importar o CSS compilado
é suficiente; consumidores não precisam escanear o src da biblioteca no Tailwind.

# Receita Next opt-in

O core permanece independente de framework. Esta receita foi executada fora do
workspace, instalando os dois tarballs reais em um app Next 16.5.0, React 19.3.1 e
TypeScript 6.0.3, com `strict: true` e `skipLibCheck: false`. Não é um terceiro
package nem um adapter publicado. As versões usadas são evidência do ensaio,
não uma exigência para todos os consumidores.

## Fronteira server/client e CSS

No layout raiz, importe uma vez `uiux-base/styles.css`. Para estilos separados,
use `tokens.css`, `reset.css` e `components.css` nessa ordem, em vez do agregado.
Não é necessário escanear o source da biblioteca no Tailwind do host.

Mantenha páginas e conteúdo estático como Server Components. Componentes da
biblioteca que usam estado/contexto devem ser importados por uma fronteira
`"use client"` do consumidor; ela continua sendo pré-renderizada pelo Next.
Não desabilite SSR com `ssr: false` para esconder erros de hidratação.

```tsx
// app/layout.tsx — Server Component
import "uiux-base/styles.css";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
```

```tsx
// app/CompositionClient.tsx
"use client";
import { FAQ, Section, SectionHeading } from "uiux-base";

export function CompositionClient() {
  return (
    <Section aria-labelledby="perguntas">
      <SectionHeading headingId="perguntas" title="Perguntas frequentes" />
      <FAQ items={[{ id: "prazo", question: "Como consultar o prazo?",
        answer: "Consulte as condições informadas nesta página." }]} />
    </Section>
  );
}
```

O conteúdo e o `<summary>` do FAQ chegam no HTML; o disclosure nativo funciona
com JavaScript desligado. O consumidor escolhe heading levels e IDs únicos.

## Mídia com next/image

Importe `uiux-base/media.css` no layout do segmento que usa mídia. A entrada
`uiux-base/media` fica somente no Client Component desse segmento. Não importe
Kanban, Query, RHF ou Zod para usar o visualizador.

```tsx
// app/media/MediaClient.tsx
"use client";
import Image from "next/image";
import { useState } from "react";
import type { MediaFrameImageProps } from "uiux-base";
import { MediaViewer, type MediaViewerItem } from "uiux-base/media";

function nextImage({ width, height, srcSet: _srcSet, ...props }: MediaFrameImageProps) {
  const image = { ...props, sizes: props.sizes ?? "(max-width: 672px) 100vw, 672px" };
  return width && height
    ? <Image {...image} width={width} height={height} />
    : <Image {...image} fill />;
}

export function MediaClient({ items }: { items: readonly MediaViewerItem[] }) {
  const [index, setIndex] = useState(0);
  return <MediaViewer items={items} index={index} onIndexChange={setIndex}
    renderImage={nextImage} label="Galeria de amostras" />;
}
```

Preserve os callbacks `onError` e `onLoad`, além de alt, classes e estilos. O
spread acima os encaminha; descartá-los impede fallback e recuperação. O Next
gera o próprio `srcSet`. Prefira dimensões intrínsecas; `fill` depende do frame
posicionado com proporção definida. URLs remotas exigem a configuração do host
no Next. Segredos, loaders privilegiados e contratos de dados ficam no app.

Passe apenas itens serializáveis da página server; funções como `renderImage`
são definidas no cliente. No ensaio, a página usou `connection()` para verificar
SSR por request; isso é uma escolha do exemplo, não requisito da biblioteca.

`prefetchNext` permanece desligado por padrão. Se ativá-lo com um renderer que
transforma URLs, forneça `prefetchSrc` coerente com o recurso final ou mantenha
o prefetch desligado. O core não conhece o otimizador de imagens do Next.

## Evidência e limites

Build Next/Turbopack, tipos estritos, HTML sem JavaScript, CSS carregado apenas
no segmento de mídia, imagem otimizada HTTP 200, dimensões 320×180 e hidratação
sem erro passaram. Um HTTP 503 controlado reproduziu o defeito do renderer que
descartava handlers; após corrigir o exemplo, o fallback apareceu e tentar
novamente recuperou a imagem e o foco. Os tarballs mantiveram seus hashes.

Este ensaio usa fixtures locais, sem auth, API, requests externos ou projeto de
cliente. Ele não declara suporte universal a qualquer plugin/versão do Next.
Veja [catálogo e receitas](catalog-and-recipes.md) e
[seleção pelo Codex](codex-selection.md).

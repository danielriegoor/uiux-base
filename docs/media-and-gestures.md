# Mídia progressiva e gestos

MediaFrame continua no core para proporção, dimensões, contain/cover e renderer. A entrada opcional uiux-base/media acrescenta MediaViewer, ProgressiveVideo e createMediaGroup, sem instalar motor visual. Importe o CSS base escolhido e uiux-base/media.css; o agregado base não inclui os estilos exclusivos de mídia.

O viewer recebe itens com IDs estáveis e índice controlado. O consumidor recebe a mudança de índice e seu motivo, fornecendo conteúdo e navegação. Botões, teclas e contador permanecem disponíveis sem rotação. Prefetch da próxima variante é opcional e usa a URL prefetchSrc do próximo item, com fallback para src. O consumidor escolhe a variante; o módulo deduplica e limpa a tentativa de imagem. Com renderer que gera outras URLs, informe a variante correspondente ou mantenha prefetchNext desligado. O renderer genérico permite adaptar next/image no consumidor sem importar Next no pacote.

A rotação é opt-in. Sua intenção de tocar é diferente da elegibilidade: viewport, aba e movimento reduzido podem suspendê-la. Voltar à aba não desfaz pausa manual nem compensa ticks antigos. Conteúdo e navegação manual continuam disponíveis sob reduced motion.

O swipe só confirma no fim do mesmo toque: abs(dx) >=48px por padrão e abs(dx)>abs(dy). O limiar é configurável. 47px, empate, vertical dominante, segundo dedo, pinch, cancelamento ou troca de ID não avançam. A área usa touch-action:pan-y pinch-zoom para preservar rolagem e zoom. Um swipe reconhecido emite uma mudança e suprime apenas seu clique residual; tap, teclado e clique independente continuam funcionando.

ProgressiveVideo renderiza poster, dimensões e ação no SSR, com preload=none e sem src/source de vídeo inicial. Preview mudo depende de opção explícita e de viewport, aba, movimento reduzido e economia de dados. Para áudio, o play é solicitado no handler do gesto; rejeição volta à apresentação recuperável. Não confundir autoplay autorizado com reprodução comprovada: o QA observa playing e progresso do tempo.

Cada tentativa carrega uma geração e uma identidade de recurso/variante. Resolver A depois de B no mesmo elemento não pode mudar fase, src, mute, pause ou grupo de B. Setup/cleanup e StrictMode são simétricos; ações automáticas adiam o início até confirmar a geração corrente, e ações manuais preservam a ativação do usuário.

O grupo coordena somente players que receberam a mesma instância de createMediaGroup. Crie essa instância por composição e mantenha sua identidade estável, por exemplo em useState. Registro e limpeza usam tokens para uma instância antiga não remover a nova. Um vídeo de fora do grupo nunca é pausado por ele. Não usar seletores globais de todos os vídeos da página.

Fixtures do demo são geradas localmente com formas/tom sintéticos. Não incluem assets de marca, cena Blender ou vídeo de projeto de origem. O módulo não adiciona Next, Three, GSAP, Lenis ou Remotion; motores e adapters especializados continuam decisões futuras/consumidoras.

Valide source, pacote instalado, SSR/hidratação e navegador separadamente. No browser, conte requisições e confirme reprodução/gesto, viewport/visibilidade, toque vertical/pinch, foco e reduced motion. Uma Promise resolvida no teste não comprova saída de áudio em dispositivo físico.

## Uso básico

O módulo é opt-in e não exige os peers do Kanban. Escolha um CSS base; não
importe o agregado junto de tokens/reset/components novamente.

```tsx
import { useState } from "react";
import "uiux-base/styles.css";
import "uiux-base/media.css";
import { MediaViewer, ProgressiveVideo, createMediaGroup } from "uiux-base/media";

const items = [
  { id: "horizontal", src: "/horizontal.webp", alt: "Descrição da imagem horizontal", dimensions: { width: 480, height: 270 }, ratio: 16 / 9 },
  { id: "vertical", src: "/vertical.webp", alt: "Descrição da imagem vertical", dimensions: { width: 300, height: 420 }, ratio: 16 / 9 }
];

export function Gallery() {
  const [index, setIndex] = useState(0);
  return <MediaViewer items={items} index={index} onIndexChange={(next) => setIndex(next)} />;
}

export function VideoPair() {
  const [group] = useState(() => createMediaGroup());
  return <>
    <ProgressiveVideo group={group} label="Primeiro vídeo" src="/primeiro.mp4" poster="/primeiro.webp" dimensions={{ width: 320, height: 180 }} />
    <ProgressiveVideo group={group} label="Segundo vídeo" src="/segundo.mp4" poster="/segundo.webp" dimensions={{ width: 320, height: 180 }} />
  </>;
}
```

Os caminhos, conteúdo e autorização de mídia são do consumidor. `labels`
personaliza ações; `fit`/`position`/`ratio` pertencem a cada item. Um frame comum
com `fit="contain"` mantém a imagem inteira e estabiliza a altura da galeria.
`rotation` e `prefetchNext` são opções separadas e desligadas por padrão;
`preview` também é desligado por padrão. Sem IntersectionObserver, ações
automáticas aguardam visibilidade, enquanto a navegação e o play manuais seguem.
Ao compor no Dialog, preserve o host de tema e o retorno de foco ao trigger.

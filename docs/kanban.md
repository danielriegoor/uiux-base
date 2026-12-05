# Kanban e ordenação opcionais

Esta capacidade tem entrada própria. O import raiz permanece utilizável sem os
peers de arraste e sem carregar seu JS, tipos ou CSS.

```sh
npm install uiux-base @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
```

```tsx
import "uiux-base/styles.css"; // uma vez no bootstrap
import "uiux-base/kanban.css"; // apenas na feature que usa o quadro
import { Kanban, SortableList } from "uiux-base/kanban";
```

Os peers são opcionais no package, porque o npm não expressa peer por subpath.
São necessários ao usar /kanban. O pacote já fornece CSS compilado; o consumidor
não precisa escanear src nem instalar Tailwind para obter o layout da biblioteca.
Carregue a feature por import dinâmico quando ela não fizer parte da primeira
tela. Não importe seu CSS no bootstrap de uma aplicação que não usa o módulo.

## Controle e confirmação

IDs são estáveis e independentes da posição. Colunas e itens são controlados
por props; o renderizador recebe dados de apresentação do consumidor. Kanban
não conhece etapas de CRM, permissões, API ou regras de transição de negócio.

KanbanProps recebe columns (id/label/cards), renderCard e onMove. Cada cartão
tem id estável, label opcional para os anúncios e disabled opcional. O renderer
recebe columnId/isOverlay. A intenção tem cardId, from e to (columnId/index);
o índice de destino é o final, depois de retirar a origem. SortableListProps
recebe items, renderItem e onReorder; seu renderer também distingue isOverlay.
Ambos aceitam label, className, portalContainer e labels de ações/estados.

Um drop válido ou a alternativa nativa gera uma intenção. Mesmo lugar, destino
ausente/bloqueado, item desabilitado e Escape não geram persistência. O adapter
decide aceite, rejeição ou conflito e fornece novas props canônicas. pending
protege a interação enquanto a intenção está em tratamento; rejected informa
o resultado visível. Reverter a projeção local não desfaz um efeito remoto.

Na SortableList, arrastar ou usar controles nativos muda só o rascunho.
Confirmar chama onReorder uma vez com previousIds/orderedIds. Cancelar descarta
o rascunho; sem mudança não há comando. Só as props do consumidor definem a
ordem canônica. Uma Promise do callback ajuda a controlar espera e falha na UI,
sem garantir persistência. Não há retry, HTTP ou storage interno.

Se uma origem ou destino participante do rascunho ficar disabled antes de
Confirmar, a lista retorna à ordem canônica sem emitir a intenção. Reabilitar o
item não revive o rascunho antigo. Ao trocar conta/recurso, use uma key de escopo
na composição para reiniciar gesto e draft; vincule a operação ao escopo capturado
no adapter. Os controles visuais não substituem autorização no servidor.

## Altura, scroll e foco

O quadro precisa de altura disponível no consumidor. Use a cadeia de layout
com altura definida e min-height:0/min-width:0 até o quadro: scroll horizontal
no board e vertical nas colunas. Um portal não corrige altura ou clipping do
layout. No demo, o workspace evita cabeçalhos redundantes que consumiriam o
viewport baixo; a mesma fixture aparece dentro de um diálogo com altura limitada.

O ghost usa o host do tema fora do conteúdo transformado/recortado do diálogo,
com camada acima dele. Não recebe interação, foco ou leitura duplicada. A alça
permite arraste; o corpo do cartão mantém o gesto de scroll. Teclado, Escape e
alternativa por controles nativos fazem parte do fluxo. O foco deve acompanhar
o item mesmo quando ele muda de pai React ao atravessar colunas.

Dentro de Dialog, ligue onDraggingChange ao guard onEscapeKeyDown do consumidor.
O Radix trata Escape na captura do document e o sensor dnd-kit depois; sem a
ponte, o diálogo pode fechar antes de o arraste ser cancelado. Uma ref mantém
essa informação síncrona sem aguardar um render:

```tsx
const dragging = useRef(false);

<DialogContent onEscapeKeyDown={(event) => {
  if (dragging.current) event.preventDefault();
}}>
  <Kanban {...kanbanProps} onDraggingChange={(active) => { dragging.current = active; }} />
</DialogContent>
```

Use a mesma ponte com SortableList e limpe o estado ao fechar a composição.
onDraggingChange(false) ao encerrar/desmontar o gesto remove a trava do consumidor.
Isso não cria outro registry de overlays nem acopla o import raiz aos peers.

Tema, raios, spacing e camadas vêm dos papéis da fundação. Use ThemeScope fora
de ancestrais com clipping/transform; um portal dentro de tal ancestral continua
sujeito a ele. Marca e significado de cores permanecem no consumidor. Nenhum
asset, domínio ou dado dos projetos auditados faz parte da capacidade.

Exemplo executável: demo /patterns/kanban. Contratos, testes e limites do
checkpoint: [PRD 005](prds/0010-uiux-base-0-3/005-kanban-e-ordenacao.md).

# Catálogo e receitas por tarefa

Os estilos opcionais usam subcamadas `theme.uiux-optional` e
`utilities.uiux-optional`. As declarações diretas do core/host nessas camadas
mantêm prioridade, mesmo quando o CSS opcional chega por lazy loading. Assim,
utilitários compartilhados não desfazem a sidebar, o layout responsivo ou tokens
do host. Se o host sobrescrever uma propriedade, deve fornecer também as suas
variantes de interação desejadas. A precedência do host é intencional.

O catálogo separa capacidade, composição e identidade. O consumidor escolhe o
que usa e fornece marca, conteúdo, dados, navegação, validação e persistência.
Uma página comercial pode ser neutra ou tecnológica; uma composição editorial
pode usar qualquer preset. A biblioteca não contém a identidade da RiegosDev.

O demo mantém a entrada em `/components`. `/catalog` apresenta critérios de uso,
contratos, acessibilidade, dependências, CSS e exemplos. O metadata está em
`apps/demo/src/catalog/capabilities.ts`; não importa runtimes para listar nomes.
Seu teste compara o inventário com os exports reais e com os seis CSS do manifesto.

## Disponibilidade

| Categoria | O que significa | Exemplo |
| --- | --- | --- |
| Disponível | Export distribuído pelo pacote e exercitado pelos gates | Card, Field, DataTable, Kanban, MediaViewer |
| Receita | Composição/adapters do exemplo ou consumidor, sem API npm própria | Formulário RHF/Zod, cache/editor, Next |
| Experimental | Exigiria implementação e evidência explicitamente marcadas | Nenhuma capacidade experimental é distribuída na 0.3.0 |

Blender, Three, GSAP, Lenis e Remotion permanecem estudos futuros. O novo
refactor RiegosDev/LP Store é consumidor futuro e não origina padrão, asset ou
gate desta versão. Dependência presente em outro projeto não prova adoção aqui.

## Seleção mínima

| Necessidade | Entrada e composição | Estado/integração |
| --- | --- | --- |
| App com navegação persistente | app-kit, shell, headers, estados e coleções | Router e autorização pertencem ao consumidor |
| Página com conteúdo e ações | Container, Section, SectionHeading, CardGrid, Card | Conteúdo e CTA próprios; altura natural por padrão |
| Formulário | Field, Input, PasswordInput, SubmitBar e overlays | RHF/Zod só quando necessários; schemas na fronteira |
| Fluxo de etapas | Stepper e estado controlado | Indicador de progresso; não é engine de wizard |
| Perguntas e respostas | FAQ com details/summary nativos | Respostas permanecem no HTML inicial |
| Quadro/reordenação | `uiux-base/kanban` e `kanban.css` | Peers dnd-kit; intenção controlada, confirmação e rollback |
| Imagem estática | MediaFrame core | Dimensões/ratio/fit e renderer do consumidor |
| Galeria/vídeo | `uiux-base/media` e `media.css` | Sem engine; rotação, prefetch e preview opt-in |
| Cache/editor | Receita StateLab | Query no exemplo, sessão por recurso, revisão/CAS/recibos |
| Next | [Receita de consumo](next-consumer.md) | Fronteira Client e next/image fornecidos pelo consumidor |

React e React DOM 18/19 são peers. Radix, CVA, clsx, tailwind-merge, Lucide,
Sonner e TanStack Table compõem a fundação existente. Tailwind/Vite/TypeScript,
testes, Changesets e validadores são ferramentas de build/QA. RHF, Zod e Query
ficam nos exemplos correspondentes. Zustand/Zundo não foram necessários ao
histórico desta entrega e não são dependências do core.

## Quatro composições independentes

| Rota | Tarefa demonstrada | Carregamento opcional |
| --- | --- | --- |
| `/recipes/operational` | Fila, filtros e movimento de cartão controlado | Apenas Kanban/dnd-kit |
| `/recipes/commercial` | Comparação, FAQ e confirmação de escolha local | Apenas core |
| `/recipes/editorial` | Conteúdo com índice e galeria | Apenas módulo de mídia |
| `/recipes/technology` | Guia e JSON de configuração local | Apenas core; link abre receita de estado |

Cada módulo é lazy. O wrapper compartilha apenas aparência e estrutura; não
importa todas as receitas ou todas as libs. Preset legacy/modern e identidade
neutra/A/B são controles independentes e preservam o estado da tarefa ao mudar.
As marcas A/B são fixtures sintéticas, sem associação obrigatória com um nicho.

O demo Vite continua SPA. As receitas têm teste SSR em Node; o consumidor Next
testado produz HTML real e funciona com JavaScript desligado antes da hidratação.
Informações essenciais ficam em headings, parágrafos, listas e FAQ, com mídia
reservando dimensões. Movimento reduzido não remove conteúdo ou ações.

O bootstrap do demo resolve uma chegada direta com fragmento cujo alvo chega
pela rota lazy: espera o título, rola sem animação e move o foco somente se o
usuário ainda não interagiu. O trabalho termina na primeira resolução, mudança
de URL ou interação. POP e reload preservam a restauração nativa. Esse adapter
pertence ao consumidor, sem API de roteamento nova na biblioteca.

## Contratos das composições

`Container` e `Section` aceitam props HTML. A seção é nomeada pelo consumidor,
por exemplo `aria-labelledby` apontando ao `headingId` de `SectionHeading`.
`headingLevel` usa1/2/3, padrão2. `CardGrid.columns` usa2/3/4 com uma coluna no
mobile; altura uniforme é decisão da composição, sem regra fixa em todo Card.

`FAQ.items` contém `id`, `question` e `answer`; cada pergunta usa summary nativo.
`Stepper.steps` contém `id`, `title` e descrição opcional; `currentStepId` marca
a etapa com `aria-current=step`. Validação, avanço e efeitos externos permanecem
em quem controla o fluxo. Nenhum componente desses importa backend ou provider.

Escolha um CSS base: agregado `styles.css` ou composição explícita
`tokens.css`/`components.css`/`reset.css` conforme o host. Não duplique o reset.
CSS de Kanban/mídia é separado. O app-kit direto depende do contrato de CSS do
host; não embute uma cópia de estilo nem importa UI de volta.

## Aplicação com Codex

Use o [guia de seleção](codex-selection.md) e os
[prompts copiáveis](prompts/prompts-copiaveis.md). Comece por público, tarefa,
conteúdo e restrições; selecione módulos, contratos, dependências e critérios de
QA antes de montar a página. Não há SDK do Codex, telemetria ou automação externa.
As medições finais de bundle e distribuição ficam no gate009 e no readback010;
um exemplo aberto no demo não comprova persistência ou publicação real.

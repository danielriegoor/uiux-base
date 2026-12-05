# Seleção modular para humanos e Codex

Comece pela tarefa do público. Identidade, composição e comportamento são decisões independentes: a mesma receita pode usar o tema neutro, o preset moderno ou tokens da marca consumidora. Uma associação não precisa de estética única; um artista não precisa do mesmo layout de outro artista. A biblioteca fornece capacidades, não uma identidade de negócio.

1. Registre público, tarefa principal, conteúdo, dispositivo, restrições e critérios de aceite. Para um clone, identifique quais relações de layout e comportamento importam e quais assets/conteúdos pertencem ao consumidor.
2. Selecione a composição mínima e consulte o catálogo. Diferencie componentes distribuídos, receitas do demo e estudos futuros. Não instale o catálogo inteiro como requisito do projeto.
3. Defina valores, eventos e fonte de verdade. O consumidor fornece dados, autorização, navegação, transporte e persistência. Declare loading/empty/error/pending, conflitos e resultado incerto quando houver escrita.
4. Escolha dependências por uso efetivo. Core e app-kit não exigem Query, RHF, Zod, Zustand, Zundo, Next, dnd-kit ou motor 3D. Kanban tem entrada/estilos e peers próprios; Media tem entrada/estilos próprios. Adapters de formulário, cache e Next pertencem aos exemplos/consumidores.
5. Monte o conteúdo antes de efeitos visuais. Preserve informações essenciais no SSR, dimensões/alt de mídia, foco, teclado, toque, reflow, contraste e reduced motion. Altura uniforme de cards é decisão da grade, não regra global do componente.
6. Valide por impacto e registre evidência. Build e pacote real provam distribuição; navegador prova geometria e gestos. Não declarar persistência, publicação ou autorização por uma simulação visual.

| Necessidade | Composição inicial | Opt-in quando necessário |
| --- | --- | --- |
| Operação | Shell, PageHeader, CollectionToolbar, DataTable, campos/estados | Kanban, receita Inbox/Query, URL adapter |
| Comercial | Seções, títulos, cards, FAQ, passos e CTA do consumidor | Formulário/validação e medição configurados no consumidor |
| Editorial | MediaFrame, cards, conteúdo e navegação clara | Viewer, swipe, rotação explícita e política de vídeo |
| Tecnológica | Seções, grade, demonstração e comparação de capacidades | Mídia progressiva; motor 3D só em estudo futuro separado |

O preset moderno ajusta a escala visual por papéis: controles, superfícies, mídia, overlays e pills. Use tokens e scopes em vez de espalhar raios e cores globais. O conteúdo determina proporção, densidade e alinhamento. Um scope pode ter host de portal próprio para manter a marca no diálogo/menu/ghost sem vazar para outro scope.

A versão 0.3.0 não publica SDK do Codex, cliente HTTP, backend, telemetria nem adapter Next. O exemplo Next demonstra uma fronteira client/server e fornece o renderer next/image pelo contrato genérico. Blender, Three, GSAP, Lenis e Remotion não entram por estarem presentes numa fonte. O refactor novo RiegosDev/LP Store continua consumidor futuro, fora dos exemplos e gates.

## Prompt de aplicação

“Leia o catálogo e os guias da uiux-base. Meu público é [público], precisa [tarefa], com conteúdo [conteúdo] e restrições [SSR/dispositivos/marca/mídia/dados]. Selecione somente os componentes e receitas necessários. Antes de implementar, mostre módulos, contratos de estado/eventos, dependências opcionais e critérios de QA. Preserve minha identidade e meus adapters no consumidor. Depois implemente com RED/GREEN por comportamento e valide o impacto, o pacote instalado e os fluxos no navegador.”

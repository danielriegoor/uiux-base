# PRD 004 — Operação, coleções e navegação

Status: **completed após merge deste checkpoint**. Implementação e QA concluídos.
Branch: `codex/uiux-03-004-collections`. Alvo: `main`. Versão planejada: `0.3.0`.

[Evidências de comportamento, tipos e impacto](evidencia-004.md). Revisão e CI
do head final exigidos antes de integrar; nenhuma dependência nova.

## Contexto e objetivo

Padronizar apresentação operacional sem copiar CRM/ERP ou transporte remoto.
Manter a tabela local simples e acrescentar controle explícito para dados remotos.

## Gate de entrada

003 completed; shell/menu/dialog e tokens compatíveis.

## Escopo e requisitos

- PageHeader/CollectionToolbar com title/description/actions/search/filter/count/
  view; estado controlado, disclosure com foco e sem seletores por texto.
- DataTable mantém modo client. Manual recebe estado/callbacks de página/sort/
  filtro e total/hasNext do adapter; não reaplica filtro/sort na página remota
  nem deriva total de data.length. IDs estáveis e reset de página em filtro/page
  size; loading inicial distinto de refresh quando configurado.
- Preservar drawer ao expandir grupo, router, cliques modificados e rota ativa.
  Exemplo de filtros em URL e restauração ao voltar.
- Receita visual Inbox/conversa com fixtures genéricas de lista/thread/composer
  e loading/empty/error/pending. Transporte/auth/recebimento real fora. Adapter
  de escopo será demonstrado na 006.

## Testes e critérios de aceite

RED client vs manual com dados maiores que uma página, total remoto, callbacks,
sem dupla filtragem e page reset. Header/disclosure, router real, voltar/filtros,
teclado, 320px/landscape e tabela com scroll local. Tipos/build, bundle sem
integração de negócio e npm run check:impact.
Aplicar a validação transversal e o fechamento Git do [mapa](000-mapa-execucao.md).
Aceite requer evidência do comportamento e dos requisitos, não apenas código.

## Riscos e fora do escopo

Tabela client aplicada a página remota produz total enganoso. Preservar semântica
table e ações acessíveis. Fora: cliente HTTP, inbox provider e CRM real.
Preservar outros chats, consumidores, dados, marcas e o refactor excluído.

## Fechamento e próxima PRD

Após integrar e comprovar, marcar esta PRD `completed` e a [005](005-kanban-e-ordenacao.md)
`ready for execution` se os gates estiverem satisfeitos; caso contrário `blocked: <motivo>`.
Registrar commit/PR/checks/revisão/merge/paridade e limites. Consultar a
[matriz](matriz-extracao.md) e os [prompts](prompts-0-3-001-010.md).

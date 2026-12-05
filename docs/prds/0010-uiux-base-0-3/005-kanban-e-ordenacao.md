# PRD 005 — Kanban e ordenação opcionais

Status: **completed após merge deste checkpoint**. Implementação e QA concluídos.
Branch: `codex/uiux-03-005-kanban`. Alvo: `main`. Versão planejada: `0.3.0`.

[Evidências, correções causais e isolamento](evidencia-005.md). Revisão/CI do
head final e paridade exigidas antes de integrar; publicação fica para010.

## Contexto e objetivo

Entregar quadro e reordenação sem domínio a partir dos contratos mais completos,
protegendo clipping, altura útil, teclado e confirmação única.

## Gate de entrada

004 completed; scopes/portais e coleções estabilizados.

## Escopo e requisitos

- Entrada uiux-base/kanban; multi-entry JS/d.ts/CSS/externalização, mantendo root
  e quatro exports CSS. Nunca reexportar opcionais no barrel root.
  Exportar uiux-base/kanban.css; separar scan/output para o CSS base não absorver
  estilos Kanban. Documentar o import opt-in e testar o estilo do pacote instalado.
- dnd-kit core/sortable/utilities como optional peerDependencies do package ui,
  também disponíveis em desenvolvimento. Imports JS/type restritos à entrada;
  root/app-kit não exigem peers opcionais para importar nem compilar.
- Quadro controlado com IDs/posições/colunas/renderCard/pending/rejected/onMove.
  Lista tem onReorder separado e rascunho até confirmação. Sem regras de etapa.
- Portal em host explícito com tema/camadas; moldura horizontal e colunas verticais,
  min-h/min-w e altura útil. Alça/distância, teclado, anúncios, Escape e alternativa.
- No-op, alvo inválido/disabled e cancel não persistem. Drop válido gera uma
  intenção; callback decide aceite/rollback/conflito.

## Testes e critérios de aceite

RED de estado/reordenação/comando único; Browser mouse/toque/teclado, scroll
simultâneo e ghost fora do clip em shell/modal em 320x812 e 844x390.
Dois consumidores por tarballs: root sem peers (npm ls/import/build Vite) e
/kanban com peers/tipos. Sem --legacy-peer-deps. npm run check:impact completo.
Aplicar a validação transversal e o fechamento Git do [mapa](000-mapa-execucao.md).
Aceite requer evidência do comportamento e dos requisitos, não apenas código.

## Riscos e fora do escopo

Portal sozinho não resolve altura/backend. Optional peer é por package; d.ts
raiz também pode puxar dependência. Fora: etapas de negócio, HTTP e persistência.
Preservar outros chats, consumidores, dados, marcas e o refactor excluído.

## Fechamento e próxima PRD

Após integrar e comprovar, marcar esta PRD `completed` e a [006](006-estado-e-contratos.md)
`ready for execution` se os gates estiverem satisfeitos; caso contrário `blocked: <motivo>`.
Registrar commit/PR/checks/revisão/merge/paridade e limites. Consultar a
[matriz](matriz-extracao.md) e os [prompts](prompts-0-3-001-010.md).

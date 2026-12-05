# PRD 006 — Receitas de estado e contratos

Status: **completed após merge deste checkpoint**. Código/QA/review locais concluídos;
hooks, CI e paridade são gates obrigatórios do fechamento. [Evidência](evidencia-006.md).
Branch: `codex/uiux-03-006-state`. Alvo: `main`. Versão planejada: `0.3.0`.

## Contexto e objetivo

Demonstrar fronteiras de estado remoto, editor e efeito externo com adapters
sintéticos executáveis, sem importar backend ou SDKs de produto.

## Gate de entrada

005 completed; callbacks de operação e estados públicos definidos.

## Escopo e requisitos

- Matriz local/Context/URL/Query/form/editor. Query/RHF/Zustand/Zundo só no exemplo
  que necessita, nunca obrigatórios para usar a biblioteca.
- Cache por escopo/recurso, cancelamento de leitura, geração e invalidação mínima.
  Exemplo Inbox troca de conta/recurso sem resposta antiga ou cache alheio.
- Autosave serializado/revisão esperada; editar durante save preserva dirty.
  Undo/redo só do documento, agrupamento/reset por recurso. Restaurar cria outra
  versão no adapter; salvar/renderizar/publicar são ações distintas.
- Rascunho/histórico são isolados por chave e permanecem na sessão ao alternar
  recurso. Sem descarte silencioso: A(saveV1)→editarV2→B→A preserva V2 dirty,
  inclusive quando o ACK chega com A desmontado. Revisão/status não entram no undo.
- validation-error, conflict (409), error e uncertain separados. Abortar fetch não
  cancela commit. Sem retry automático de mutação/publicação; reusar intenção só
  com comando idêntico e replay garantido pelo backend.
- Props/eventos/view models são UI; schema runtime só em fronteira não confiável.
  Sem DTO espelho, cliente HTTP ou repository padrão no package.

## Testes e critérios de aceite

Promises controladas, troca de escopo, resposta fora de ordem, reset/unmount,
edição durante save, 409, timeout após possível commit e replay idêntico/alterado
no adapter. RED/GREEN, comportamento, tipos/build e npm run check:impact.
Provar que exemplos não usam endpoint/credencial nem envio real.
Aplicar a validação transversal e fechamento Git do [mapa](000-mapa-execucao.md).
Aceite requer evidência do comportamento e dos requisitos, não apenas código.

## Riscos e fora do escopo

Cancelamento de leitura não é rollback. Retorno antigo não pode limpar dirty.
Fora: RAG/indexação/storage/auth reais e publicação de produto.
Preservar outros chats, consumidores, dados, marcas e o refactor excluído.

## Fechamento e próxima PRD

Após integrar e comprovar, marcar esta PRD `completed` e a [007](007-midia-e-gestos.md)
`ready for execution` se os gates estiverem satisfeitos; caso contrário `blocked: <motivo>`.
Registrar commit/PR/checks/revisão/merge/paridade e limites. Consultar a
[matriz](matriz-extracao.md) e os [prompts](prompts-0-3-001-010.md).

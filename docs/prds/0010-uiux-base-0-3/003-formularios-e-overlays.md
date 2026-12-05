# PRD 003 — Formulários e overlays acessíveis

Status: **completed após merge deste checkpoint**. Implementação e QA concluídos.
Branch: `codex/uiux-03-003-forms`. Alvo: `main`. Versão planejada: `0.3.0`.

[Evidências e limite de montagem do Radix](evidencia-003.md). Runtime adb964c;
hooks full por dependências verdes, revisão e CI exigidos antes de integrar.

## Contexto e objetivo

Consolidar controles e overlays para uso direto ou por adapters, sem auth,
política de senha ou validação de negócio.

## Gate de entrada

002 completed; tokens e host de portal verificados.

## Escopo e requisitos

- PasswordInput com ref/autocomplete, mostrar/ocultar, label dinâmico e botão
  sem submit. Field/Label/Description/Error compatíveis com FieldGroup.
- Estados disabled/required/invalid/pending e mensagens associados. Exemplo
  RHF/Zod opt-in no app; input comum não exige essas dependências.
- Preservar Radix em Dialog/Select/Menu/Tooltip; foco, Escape, hover transferível
  e retorno ao gatilho ou destino lógico se ele desaparecer.
- Host de portal, tema e camadas coerentes; lock de scroll empilhável sem disputa
  entre efeitos body.overflow. Modal longo limitado à viewport dinâmica.
- Hit area principal >=44px na composição, distinta da caixa visual. Status/erro
  com texto e contraste validado.

## Testes e critérios de aceite

RED para senha sem submit, IDs/ARIA e cancel. Browser com Dialog+Select/menu,
overlays empilhados, Escape/foco/restauração de scroll; teclado, texto longo,
320px, viewport baixo e zoom. Contraste medido, axe representativo, suítes
focais, tipos/build e npm run check:impact.
Aplicar a validação transversal e o fechamento Git do [mapa](000-mapa-execucao.md).
Aceite requer evidência do comportamento e dos requisitos, não apenas código.

## Riscos e fora do escopo

Captura indevida de foco, tooltip que fecha no trajeto e lock global intrusivo.
Fora: login real, geração/política de senha, envio externo e backend.
Preservar outros chats, consumidores, dados, marcas e o refactor excluído.

## Fechamento e próxima PRD

Após integrar e comprovar, marcar esta PRD `completed` e a [004](004-operacao-e-colecoes.md)
`ready for execution` se os gates estiverem satisfeitos; caso contrário `blocked: <motivo>`.
Registrar commit/PR/checks/revisão/merge/paridade e limites. Consultar a
[matriz](matriz-extracao.md) e os [prompts](prompts-0-3-001-010.md).

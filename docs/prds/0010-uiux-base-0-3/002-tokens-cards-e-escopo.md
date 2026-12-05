# PRD 002 — Tokens, Card e escopo visual

Status: **completed após merge deste checkpoint**. Implementação e QA concluídos.
Branch: `codex/uiux-03-002-tokens`. Alvo: `main`. Versão planejada: `0.3.0`.

Provas e limites: [evidência 002](evidencia-002.md) e [ledger](checkpoints-implementacao.md).
Commit runtime `99c6de1`; hooks full verdes por impacto de gerador/build.

## Contexto e objetivo

Transformar forma, densidade e mídia em contratos efetivos e neutros. O token
de raio atual existe, mas as classes rounded-* dos componentes não o consomem.

## Gate de entrada

001 completed e integrada; API pública anterior disponível como baseline.

## Escopo e requisitos

- Uma fonte gera tokens CSS/TS; papéis control/surface/media/overlay/pill,
  densidade, tipografia, spacing, elevação, camadas e motion com defaults.
- Legacy default sem provider; modern opt-in. Nenhum raio universal por nicho.
  Cada papel altera de fato seus componentes e tem fallback documentado.
- Card composto com header/body/footer/media, semânticas article/link/button
  distintas e sem interativos aninhados. Altura por conteúdo; grade decide igualdade.
- MediaFrame sem motor: dimensões, ratio, contain/cover, posição e renderer.
  Só a moldura de mídia clipa; foco e overlays do Card continuam alcançáveis.
- Scope de tema/preset opt-in e host de portal, preservando tema global html/.dark.
  Documentar API aditiva e propagação ao portal entre dois scopes isolados.
- Respeitar DAG ui -> app-kit. Não criar core público ou ciclo para compartilhar.

## Testes e critérios de aceite

RED de consumo de tokens/defaults; tema neutro e duas marcas sintéticas,
claro/escuro lado a lado com portais. Browser: título longo, CTA em duas linhas,
zoom, contain/cover, foco/menu fora do clip e layout sem altura fixa. Comparar
legacy 0.2.0; validar tokens:check, tipos/build e npm run check:impact.
Aplicar a validação transversal e o fechamento Git do [mapa](000-mapa-execucao.md).
Aceite requer evidência do comportamento e dos requisitos, não apenas código.

## Riscos e fora do escopo

Cascata Tailwind/overrides, portais fora do scope e regressão visual. Fora:
assets/marcas reais, terceiro package público e cenas 3D.
Preservar outros chats, consumidores, dados, marcas e o refactor excluído.

## Fechamento e próxima PRD

Após integrar e comprovar, marcar esta PRD `completed` e a [003](003-formularios-e-overlays.md)
`ready for execution` se os gates estiverem satisfeitos; caso contrário `blocked: <motivo>`.
Registrar commit/PR/checks/revisão/merge/paridade e limites. Consultar a
[matriz](matriz-extracao.md) e os [prompts](prompts-0-3-001-010.md).

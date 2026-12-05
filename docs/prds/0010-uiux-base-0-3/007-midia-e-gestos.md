# PRD 007 — Mídia progressiva e gestos

Status: **completed**. PR #18 integrada em `f2da713f8b46b73e262b3853544391e600745f25`.
Hooks completos, revisão do head, CI PR/main, paridade e limpeza comprovados.
[Evidência](evidencia-007.md).
Branch: `codex/uiux-03-007-media`. Alvo: `main`. Versão planejada: `0.3.0`.

## Contexto e objetivo

Entregar controladores e componentes opcionais com fallback útil, sem motor
visual obrigatório e sem adotar o refactor em andamento.

## Gate de entrada

006 completed; MediaFrame, scopes e proteção contra retorno stale disponíveis.

## Escopo e requisitos

- Entrada uiux-base/media fora do root; JS/d.ts/CSS e build verificados.
  MediaFrame básico permanece core sem engine externa.
  Estilos exclusivos do módulo em uiux-base/media.css, com scan/output isolados
  do CSS base; documentar o import opt-in. MediaFrame core continua no CSS base.
- Viewer/carrossel: índice controlável, botões/teclado, limites, contador vivo,
  play/pause explícito e autoplay opcional. Rotação depende da intenção, viewport
  e aba visíveis; respeita reduced motion e nunca sobrepõe pausa manual ao voltar.
  Reduced motion preserva conteúdo e ações, sem bloqueio por animação.
- Swipe: mesmo ID de toque, domínio horizontal e limiar documentado/configurável.
  Aceitar quando abs(dx) >= limiar e abs(dx) > abs(dy). Abaixo do limiar ou empate
  não avança. Vertical, segundo toque, pinch, touchcancel e ID
  diferente não avançam. Swipe reconhecido não produz clique residual.
- Política configurável: poster/dimensões/play no SSR inicial; exemplo poster-first
  sem src de vídeo/tracker/WebGL. Preview sem áudio condicionado à viewport/aba/
  movimento/economia de dados; áudio só por gesto.
- Play/prefetch deduplicados e protegidos por geração; falha volta a poster+ação.
  Coordenar só players registrados no grupo; liberar recursos e restaurar foco.
- Expor renderer genérico; a 008 demonstra Next no consumidor por essa API.
  Adapter Next publicável e cenas 3D ficam futuros; não copiar assets nem motores.

## Testes e critérios de aceite

RED de gesto/lifecycle, Browser toque/teclado, pan vertical/pinch, StrictMode,
timer ao ocultar/reexibir sem anular pausa manual, reduced motion, saveData e
falha de play. Medir requisições iniciais
e prefetch de próxima variante; não pausar vídeo alheio. SSR/hydration, tipos,
pacote instalado, bundle sem engine e npm run check:impact.
Aplicar a validação transversal e fechamento Git do [mapa](000-mapa-execucao.md).
Aceite requer evidência do comportamento e dos requisitos, não apenas código.

## Riscos e fora do escopo

Autoplay não prova play; hover não é única ação mobile. Fora: Blender, Three,
GSAP, Lenis, Remotion, assets de marca e novo refactor excluído.
Preservar outros chats, consumidores, dados, marcas e o refactor excluído.

## Fechamento e próxima PRD

Após integrar e comprovar, marcar esta PRD `completed` e a [008](008-catalogo-e-receitas.md)
`ready for execution` se os gates estiverem satisfeitos; caso contrário `blocked: <motivo>`.
Registrar commit/PR/checks/revisão/merge/paridade e limites. Consultar a
[matriz](matriz-extracao.md) e os [prompts](prompts-0-3-001-010.md).

# Matriz de extração — uiux-base 0.3.0

Estado: inventário revisado; implementação e provas acompanhadas nos
[checkpoints](checkpoints-implementacao.md). F01–F03 entram no checkpoint 001.
As origens são proveniência técnica, não exemplos de domínio a copiar. Revalidar
fonte e comportamento antes de cada extração; testes históricos não são execução atual.

## Fontes e limites

| Ref | Origem examinada | Evidência / limite |
| --- | --- | --- |
| BASE | uiux-base `bfa3c5a`, 0.2.0 | Código, testes e distribuição atuais; baseline de compatibilidade |
| OP | ConectaSeguroV2 main `dd2779e7`; QA Comercial `bbd899c9` | UI/contratos lidos; mudanças QA que não estão na main devem ser identificadas |
| ED | Instagram-RiegosDev/ads HEAD `88c1113b` | Worktree concorrente; separar HEAD de mudanças não integradas antes de extrair |
| CAT | Serginho, remoto `d49f87458e344e0a3ec0f7a3d7c11e241d1762c7` | Remoto 35 commits à frente do checkout consultado; CI existente não é browser novo |
| LP | Landing Pages: estudos Central/Cinema/Mapa/Conversa/Revista/Híbrido | Runtime DOM e mídia demonstrativa; métricas propostas, não conversões reais |
| DEMO | Car Fort demonstrativo, base `083478f` + mudanças locais | Sem prova de provider; dependência instalada não equivale a uso na rota |
| MEDIA | RiegosDevCloud histórico e capturas V10 | Padrões de mídia revisados; V11 ativa/dirty não é baseline estável |
| EXP | Novo refactor RiegosDev / LP Store e estudos Blender | Excluído: consumidor futuro; sem fonte/gate/asset/padrão a portar nesta versão |

## Capacidades

| ID | Origem e evidência observada | Destino / natureza | Contrato e ajuste para neutralidade | Aceite mínimo | PRD |
| --- | --- | --- | --- | --- | --- |
| F01 | BASE useAsyncState: cleanup sem setup simétrico; reprodução StrictMode ficou loading | app-kit / correção | Geração de operação e montagem, sem resultado do setup anterior | StrictMode auto-start, overlap, erro, reset/setData e unmount | 001 |
| F02 | BASE FieldGroup: hint gerado sem ligação automática | ui / correção aditiva | IDs/props para control, children ReactNode e ARIA existente | Label/help/error ligados, IDs únicos e wrapper composto | 001 |
| F03 | BASE SubmitBar e KpiCard | ui / correção aditiva | Cancelamento explícito e tone de tendência independente do valor | Botão não submete; label legado; significado com texto | 001 |
| V01 | BASE tokens 4/6/8 não governam raio; OP escala 10/12/14 e preset denso; ED/MEDIA/CAT variam | ui / tokens | Papéis control/surface/media/overlay/pill; spacing/type/elevation/density/layers/motion | Token muda componente; legacy default; modern opt-in | 002 |
| V02 | OP Card, ED Card, CAT AlbumCard, MEDIA site-card | ui / Card composto | Header/body/footer/media; informativo/link/botão; sem marca | Texto longo, CTA 2 linhas, sem interação aninhada nem foco recortado | 002 |
| V03 | CAT capas e catálogo; MEDIA posters | ui / MediaFrame | Ratio, contain/cover, foco visual, dimensões/alt e renderer | Capa inteira e crop intencional; sem Next/Three obrigatório | 002 |
| V04 | BASE tema no html; OP/ED temas de produto | ui/app-kit existentes / scope | Preservar global; scope opt-in e host de portal | Duas marcas sintéticas + portal, claro/escuro sem vazamento | 002–003 |
| U01 | OP PasswordInput/form; DEMO DemoAction | ui / controles; adapters no exemplo | Senha e field completo; política/validação no consumidor | Mostrar/ocultar sem submit, refs/autocomplete e estados | 003 |
| U02 | BASE Radix; ED dialog/tooltip custom têm lacunas | ui / overlays | Foco, hover transferível, lock composto e host explícito | Escape, foco restaurado/fallback, empilhamento e scroll | 003 |
| O01 | OP TenantPageHeader/RecordPagination; ED tabelas | ui / composição operacional | Busca/filtros/count/view controlados; sem seletor por texto | URL via adapter, disclosure, teclado e mobile baixo | 004 |
| O02 | BASE DataTable client; OP tabelas operacionais | ui / tabela | Client preservado e modo manual/controlado | Total remoto, sem dupla filtragem, page reset e eventos | 004 |
| O03 | OP Inbox Query/SSE | demo / receita de conversa | Lista/thread/composer genéricos; transporte só no adapter | Loading/empty/error/pending e troca sem conteúdo stale | 004/006 |
| D01 | OP Administrativo portaliza overlay e tem teclado; Comercial usa overlay inline | ui /kanban opt-in | Host de tema, IDs/posição, onMove e estado controlado | Mouse/toque/teclado, altura baixa, sem clip e 1 comando/drop | 005 |
| D02 | OP SortableList | ui /kanban opt-in | onReorder separado de onMove; rascunho até confirmação | Cancelar/no-op não persiste; rollback e foco | 005 |
| S01 | OP Inbox/cache; ED org-switch com caminhos distintos | exemplo / estado remoto | Chaves por escopo/recurso, geração e invalidação | Respostas fora de ordem, troca de conta e cache isolado | 006 |
| S02 | OP autosave conhecimento; ED EditorApp/DraftStore | exemplo / draft/conflito | dirty/saving/saved/error/conflict/uncertain; revisão esperada | Editar durante save, 409, timeout e retorno antigo | 006 |
| S03 | ED Zustand/Zundo e timeline | exemplo / histórico | Undo só do documento; agrupamento; UI efêmera fora | Undo/redo, reset por documento; salvar distinto de publicar | 006 |
| M01 | CAT portfolio-viewer melhora toque do hero | ui /media opt-in | Mesmo dedo, domínio horizontal, cancel/pinch, teclado | Limiar abaixo/igual/acima, sem clique residual, pan vertical | 007 |
| M02 | CAT viewer 70 páginas, WebP e prefetch deduplicado | ui /media opt-in | Uma mídia, erro local, próxima variante e limites | StrictMode sem duplicação, erro recuperável e controles | 007 |
| M03 | MEDIA CinematicVideo/coordenação; LP cena sob demanda | ui /media opt-in | Poster inicial, política e grupo de participantes | Exemplo sem src inicial; play stale/falha; não pausar player alheio | 007 |
| R01 | DEMO seções; CAT catálogo; LP variantes; OP app | demo/docs / receitas | Operacional/comercial/editorial/tecnológica são composição | Mesma receita com duas marcas; tema sem reescrever comportamento | 008 |
| R02 | BASE arquitetura; consumidores React/Vite e CAT Next | docs/exemplo / seleção | Brief → módulos → contratos → deps → QA; Next SSR/client | Pacote instalado; sem SDK Codex/backend/telemetria | 008 |
| Q01 | BASE tarballs/check-types/workflows | scripts/docs / QA npm | Root/CSS/app-kit e opcionais/fachada/versões | React18/19, TS sem skipLibCheck, Vite e ausência dos opcionais | 009–010 |

## O que revisar antes de extrair

- Traduzir seletores globais/body:has e textos como hooks de CSS para variantes
  próprias. Densidade não pode reduzir indevidamente a área acionável.
- CardMedia pode recortar; Card, foco, menu, tooltip e drag não herdam esse recorte.
  Altura uniforme é escolha da grade consumidora, não regra global de card.
- Hero DEMO com autoplay contínuo é caso negativo. Dialog/tooltip locais ED
  não substituem primitiva com foco completo. Coordenador MEDIA que pausa todos
  os vídeos vira grupo de participantes explicitamente inscritos.
- Não portar números de catálogo, nomes, fontes, cores, mensagens, papéis de
  tenant, integrações, armazenamento ou segurança de produto para o core.
- Motion/Recharts/Remotion/GSAP/Three/Lenis/Blender não entram por estarem
  instalados na origem. RHF/Query/Zustand/Zundo ficam nas receitas opt-in.

## Proveniência reproduzível

BASE: `packages/ui/src/components`, `packages/app-kit/src/hooks/useAsyncState.ts`,
`packages/ui/src/tokens/theme.json`, scripts de pacote e workflows.
OP: `frontend/src/pages/super-admin/administrative/AdministrativePipeline.tsx`,
`frontend/src/components/SortableList.tsx`, `TenantPageHeader.tsx`, `ui/password-input.tsx`,
`frontend/src/hooks/useInbox.ts`, `frontend/src/pages/Conhecimento.tsx` e contratos de pipeline.
ED: `src/editor/ui/EditorApp.tsx`, `scripts/editor/draft-store.mjs`,
`src/features/operacoes/org-switcher.tsx`, `src/hooks/use-active-org.ts` e loaders de miniatura.
CAT: [viewer no SHA](https://github.com/T-Riego/serginho-preview/blob/d49f87458e344e0a3ec0f7a3d7c11e241d1762c7/src/components/sites/serginho-barbosa/portfolio-viewer.tsx),
`hero-carousel.tsx`, `album-card.tsx`, `site.css` e testes de gestos/cascata.
MEDIA: `components/experience/CinematicVideo.tsx` e `media-coordinator.ts`.
Fonte privada/temporária pode faltar em outro host: implementar pelo contrato,
com fixtures sintéticas e testes, sem depender de caminhos locais.

[Mapa](000-mapa-execucao.md) · [Prompts](prompts-0-3-001-010.md)

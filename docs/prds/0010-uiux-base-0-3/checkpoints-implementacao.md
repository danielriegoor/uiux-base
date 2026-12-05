# Checkpoints da implementação 0.3.0

Autorização de 04/12/2026: executar todos os slices até a conclusão, com checkpoints,
hooks e testes por impacto. Origem: solicitação explícita de Daniel neste chat.
Alvo exclusivo: danielriegoor/uiux-base; versão final 0.3.0. Nenhuma ação nos
projetos de origem ou no refactor novo. Publicação só do candidato final validado.

## Política de validação

O destino não possuía hooks ativos e sua CI sempre executava o gate completo.
A primeira fatia acrescenta seleção auditável por impacto e hooks versionados,
sem remover o gate completo de release. Alterações da própria política, build,
dependências ou impacto não reconhecido ampliam a validação conservadoramente.
Não reutilizar prova de outro candidato nem testar substituto não staged.

## Progresso

| Slice | Estado | RED/GREEN e validação | Commit / PR / checkpoint |
| --- | --- | --- | --- |
| 001 Fundação e proteção de testes | completed | RED/GREEN 20 focais; bootstrap: 58 React + 12 planner; ajuste legado: 18 testes em 6 arquivos por impacto; CI PR/main verde | PR #12; main 217566548c1be7019ff177a48de17f0e3f25e743; paridade e limpeza comprovadas |
| 002 Tokens, Card e scopes | completed | [RED/GREEN e browser](evidencia-002.md); 11 viewports, zoom nativo 200%, 8 comparações registry, 15 sombras; hook full: 79 React +12 planner; CI PR/main verde | PR #13; main 54c0eaaca74618e4012c2cf6282899588522ad7d; review H3f8c30a, paridade e limpeza comprovadas |
| 003 Formulários e overlays | completed | [RED/GREEN e limites](evidencia-003.md); core35focais +demo6; Chrome6viewports/zoom200/axe/contraste, stack/foco; full96React+12planner; CI PR verde | PR #14; main6168345ef8aa516226e20cf6616a9701404899fc; H4b742ae, paridade e limpeza comprovadas |
| 004 Operação e coleções | completed | [RED/GREEN](evidencia-004.md); browser8viewports/probe; impact92/27 inicial,85/24 fix,93/27 push; CI PR verde | PR #15; mainf33ad42537d9146e886e6ec5bc7516c474eb61eb; He73f3d1, paridade e limpeza comprovadas |
| 005 Kanban e ordenação | completed | [Isolamento e RED/GREEN](evidencia-005.md); core21/planner19, Lab3/guard2; Chrome2x10/10+12layouts;4consumidores18/19; hooks full139React+19planner verdes | PR #16; H e5cfc765a3d8ecb6064406203ca7642bab4610c6; M996906d90ab4ceeac746b05bbef3927544a3ae19; CI PR verde, paridade/limpeza comprovadas |
| 006 Estado e contratos | completed | [Evidência](evidencia-006.md): core25, UI10, guard5/rota1; Chrome10+retry/zoom200; grafo/rede compilados; full174 e delta impact63/13; CI PR/main verdes | PR #17; H0566c7c852ac1d0d746ef19ae4455e431659b5af; M a0cb95d95fa91e14595d92ffff94cb16ce6983bd; paridade/limpeza comprovadas |
| 007 Mídia e gestos | completed | [Evidência](evidencia-007.md): core21, demo3, Chrome17; quatro consumidores SSR/hydration18/19; hooks full205React+19planner | PR #18; H1d31ae7a9a4c637fd503e3816e1daf08eacfd087; M f2da713f8b46b73e262b3853544391e600745f25; CI PR47486990250/main47487305037 verdes, paridade/limpeza comprovadas |
| 008 Catálogo e receitas | completed | [Evidência](evidencia-008.md): seis composições, quatro receitas, Next externo, fix cascata; hooks full235+19, preview final9 | PR #19; H9cdd3e760a833f0d7c99a9efd65496b5578f499c; M4cf92af3e24a9610097edf39af38ed61a458c766; CI PR47491395872/main47491630536 verdes, paridade/limpeza comprovadas |
| 009 QA e candidato 0.3.0 | completed | [Evidência](evidencia-009.md): hooks full 243 workspaces +19 planner +16 package-input +36 release; quatro consumidores; legado/Next, audit zero; artefato de M idêntico | PR #20; H dc0f128c22a43f119cb1286387a0d29e72851f8c; M 7f36ecd37b4ae4f586238c0219fa8915e866b46b; CI PR47497628614/main47497943207 verdes, paridade/limpeza comprovadas |
| 010 npm e readback | completed, registro neste checkpoint | [Evidência](evidencia-010.md): ambos latest0.3.0, SHA512/provenance/M verificados; instalação pública anônima nas quatro matrizes; recovery real sem reenvio | tag v0.3.0 em M da009; publish47498860826 attempt3 verde; fechamento documental em codex/uiux-03-010-publish, tag preservada |

Cada checkpoint registra seleção/razões, evidências observadas, review, SHA/PR,
paridade e eventuais limites. Testes existentes verdes não encerram requisitos
novos. Nenhum estado concluído deve ser inferido desta tabela antes das provas.

O fechamento documental da 010 usa somente checks de links e diff, selecionados
pelos hooks de impacto. Sua integração não reempacota nem republica a 0.3.0.

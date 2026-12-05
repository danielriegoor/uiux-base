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
| 004 Operação e coleções | completed após merge deste checkpoint | [RED/GREEN](evidencia-004.md); core18focais/demo5; browser8viewports/probe; hook impact92testes/27arquivos; correção TS2312 e artefatos runtime idênticos | a79a53c +fix tipos; PR/review/CI/paridade no fechamento GitHub |
| 005 Kanban e ordenação | ready após merge 004 | arquitetura optional/confirmar lista preparada em leitura | pendente |
| 006 Estado e contratos | aguardando 005 | pendente | pendente |
| 007 Mídia e gestos | aguardando 006 | pendente | pendente |
| 008 Catálogo e receitas | aguardando 007 | pendente | pendente |
| 009 QA e candidato 0.3.0 | aguardando 008 | gate integral reservado ao candidato final | pendente |
| 010 npm e readback | aguardando 009 | publicar apenas candidato verificado | pendente |

Cada checkpoint registra seleção/razões, evidências observadas, review, SHA/PR,
paridade e eventuais limites. Testes existentes verdes não encerram requisitos
novos. Nenhum estado concluído deve ser inferido desta tabela antes das provas.

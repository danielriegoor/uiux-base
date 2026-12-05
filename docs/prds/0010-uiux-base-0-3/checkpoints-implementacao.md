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
| 001 Fundação e proteção de testes | completed após merge deste checkpoint | RED/GREEN 20 focais; bootstrap: 58 React + 12 planner; ajuste legado: 18 testes em 6 arquivos por impacto, builds/tipos verdes | 52d9523 + a45100a; PR #12, review/paridade antes do merge |
| 002 Tokens, Card e scopes | ready após merge 001 | baseline registry 0.2.0 capturada; implementação pendente | pendente |
| 003 Formulários e overlays | aguardando 002 | pendente | pendente |
| 004 Operação e coleções | aguardando 003 | pendente | pendente |
| 005 Kanban e ordenação | aguardando 004 | pendente | pendente |
| 006 Estado e contratos | aguardando 005 | pendente | pendente |
| 007 Mídia e gestos | aguardando 006 | pendente | pendente |
| 008 Catálogo e receitas | aguardando 007 | pendente | pendente |
| 009 QA e candidato 0.3.0 | aguardando 008 | gate integral reservado ao candidato final | pendente |
| 010 npm e readback | aguardando 009 | publicar apenas candidato verificado | pendente |

Cada checkpoint registra seleção/razões, evidências observadas, review, SHA/PR,
paridade e eventuais limites. Testes existentes verdes não encerram requisitos
novos. Nenhum estado concluído deve ser inferido desta tabela antes das provas.

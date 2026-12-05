# Estado e contratos no consumidor

A biblioteca oferece apresentação e eventos. A aplicação escolhe a fonte de verdade, o transporte e a persistência. As receitas do demo usam apenas memória e duas contas sintéticas; não oferecem backend, autenticação ou publicação real.

| Estado | Escolha inicial | Limite |
| --- | --- | --- |
| Abrir menu, tab, foco | useState/useReducer | Estado efêmero da instância; não enviar ao servidor |
| Tema ou dependência compartilhada | Context restrito à árvore | Não transformar Context em cache remoto global |
| Busca, página, filtros e view navegáveis | URL + adapter do consumidor | Preservar Back/Forward e normalizar parâmetros |
| Lista e conversa remotas | TanStack Query no exemplo | Chave inclui conta e recurso; retry de leitura é decisão explícita |
| Entrada e validação de formulário | React Hook Form + Zod no exemplo de formulários | Schema em fronteira não confiável; UI recebe valores/erros/eventos |
| Histórico de conteúdo do editor | Reducer past/present/future | Undo/redo só do documento; excluir seleção, loading e revisão remota |
| Store compartilhada mais complexa | Avaliar necessidade antes de adicionar Zustand/Zundo | Não são dependências nem uma API publicável desta versão |

## Leitura, troca de conta e invalidação

A Inbox usa uma chave de lista por conta e uma chave de conversa por conta + ID. IDs iguais em contas distintas são recursos distintos. O adapter recebe AbortSignal para leituras; o consumidor também protege a apresentação contra resposta antiga. Cancelar uma leitura não desfaz um comando que já chegou ao servidor. Uma resposta ou erro tardio da conta A não pode aparecer na conta B.

O comando captura a chave do recurso no momento da ação. Depois da conclusão, invalida somente a lista e a conversa daquele escopo, mesmo que a interface já tenha mudado de conta. Não usar placeholder global de outra conta para disfarçar loading. Dados e rascunhos pertencem à chave completa.

## Editor, autosave e histórico

O documento contém título e corpo. Agrupamento de digitação tem uma fronteira explícita; blur ou outro campo encerra o grupo. Undo e redo não recuperam status de rede, revisão ou seleção. Uma edição após undo elimina o ramo de redo. Trocar de documento seleciona o rascunho/histórico daquela chave; voltar recupera o trabalho anterior dentro da sessão, sem descarte silencioso nem transporte de dados para outra conta.

O estado de uma tentativa de escrita vive na sessão do recurso, fora do histórico e do ciclo de montagem do editor. Voltar ao documento A enquanto um save de A está em curso não inicia outra escrita concorrente; o documento B continua independente. Autosave é desligado por padrão e serializado por chave quando habilitado por intervalo explícito. A resposta do snapshot V1 atualiza a revisão e a base salva, mas não substitui o rascunho V2 digitado enquanto a chamada estava pendente. Dirty compara conteúdo, portanto undo até a base salva pode deixar o documento limpo.

Uma falha de leitura conserva o rascunho e oferece nova leitura separada do descarte. Se a leitura encontra outra revisão, apresenta conflito e mantém o trabalho local. Recarregar descartando o rascunho exige ação explícita. A sessão do exemplo vive na rota: não há armazenamento persistente após recarregar ou abandonar a receita.

A atividade pendente também pertence à sessão: salvar, restaurar, publicar,
consultar recibo e repetir intenção têm feedback distinto, inclusive ao trocar
de recurso ou remontar a aba. Consultar um resultado não deve aparecer como
uma nova gravação. Essa atividade e a leitura em curso ficam fora do histórico.

Cada comando informa a revisão esperada. O adapter sintético valida o comando e aplica CAS. Um conflito de revisão (409) é diferente de validação, falha confirmada e resultado incerto. Não repetir mutação ou publicação automaticamente. Uma intenção é imutável: replay só aceita escopo, operação, revisão e conteúdo idênticos; a consulta à intenção acontece antes do CAS, permitindo recuperar o comprovante original mesmo após revisões posteriores.

Timeout depois de possível commit deixa a sessão incerta. Bloquear novas escritas até consulta autoritativa ou replay explícito idêntico; abortar fetch ou desmontar a UI não prova rollback. Ausência de comprovante ainda não prova que uma tentativa em curso terminou. O servidor real deve garantir essas propriedades; uma receita no navegador não substitui idempotência e autorização server-side.

Salvar, preparar prévia e publicar são ações separadas. Prévia não salva. Publicar aponta uma revisão conhecida e exige ação explícita. Restaurar conteúdo de versão antiga cria uma nova revisão e preserva a trilha anterior, em vez de reescrever a história.

## Limite de distribuição

Query, RHF e Zod pertencem às respectivas rotas do demo. Não entram no root do uiux-base ou no app-kit e não são obrigatórios para usar os componentes. O build mede as closures e a rede inicial, incluindo a separação entre formulário, Kanban e receita de estado.

Referências de comportamento: [chaves de Query](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys) e [cancelamento de Query](https://tanstack.com/query/latest/docs/framework/react/guides/query-cancellation). Os testes do exemplo usam Promises controladas para exercitar troca de escopo, ordem de respostas, CAS, edição durante save e timeout pós-commit.

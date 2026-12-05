# Coleções controladas e navegação

PageHeader organiza título, descrição, ações e conteúdo complementar.
CollectionToolbar recebe busca, filtros, contagem, visualização e ações por
props; não conhece endpoint, Router, permissões ou persistência. O consumidor
decide o significado dos filtros e da contagem, e o nível do heading na página.

DataTable continua em modo client quando manual é omitido: busca, ordenação e
paginação ocorrem nos dados fornecidos. Esse modo serve a uma coleção local
completa, não a uma página já processada por uma API.

DataTableProps continua sendo um objeto extensível por interfaces existentes;
ComponentProps e spreads antigos permanecem client. Para anotar props do modo
novo, use ManualDataTableProps. Overloads aceitam os dois modos e exigem stable
ID e total/hasNext apenas no ramo manual, sem transformar o tipo legado em união.

No modo manual, getRowId é obrigatório e manual contém state, onStateChange e
totalRows ou hasNext. O state inclui pagination:{pageIndex,pageSize}, sorting e
globalFilter. As linhas são exibidas na ordem recebida; a tabela não filtra,
ordena ou recorta novamente a página do adapter. O total vem do adapter. Sem
total conhecido, a UI usa hasNext e mostra apenas a página atual, sem inventar
um total a partir de data.length.

```tsx
const [state, setState] = useState<DataTableState>({
  pagination: { pageIndex: 0, pageSize: 10 }, sorting: [], globalFilter: ""
});

<DataTable columns={columns} data={page.rows} getRowId={(row) => row.id}
  manual={{ state, onStateChange: setState, totalRows: page.total }}
  refreshing={isRefreshing} tableLabel="Registros" />;
```

O consumidor carrega page a partir de state. Filtro, sort e tamanho emitem um
próximo estado completo com página zero em uma única chamada. Isso evita duas
requisições por uma alteração de tamanho. pageIndex é zero-based; o texto da UI
é one-based. Um ID de índice não identifica um registro entre páginas remotas.

loading preserva o contrato bloqueante anterior; refreshing mantém as linhas
visíveis e o foco enquanto informa atualização com aria-busy e status. A escolha
de manter a página anterior e a proteção contra respostas antigas são do adapter.
showToolbar=false permite usar CollectionToolbar externo sem duplicar a busca.
O pacote não possui cliente HTTP, cache de contas ou retry de mutações.

Filtros da barra são disclosure controlado com aria-expanded/controls. Escape
do painel devolve foco ao gatilho; Escape de um popup portalado deve atuar na
camada interna. Busca, filtros e visualização têm nomes acessíveis e alvos que
cabem em mobile. A tabela continua semântica e rola em seu próprio container.

SidebarGroup.disclosure é opt-in: expanded/onExpandedChange pertencem ao app.
Sem a prop, a sidebar mantém o grupo estático anterior. Expandir um grupo não é
navegação e não fecha o drawer. Links usam createRouteNav com o pathname; o
renderLink do consumidor preserva o Router, aria-current, cliques modificados,
target e download. Fechar drawer visual não é autorização de rota.

A receita /patterns/collections mostra filtros no search da URL, histórico de
voltar/avançar e conversas fictícias com lista, thread, composer e estados.
URL guarda estado compartilhável; rascunho de mensagem fica local ao recurso.
Nenhum recebimento/envio real, credencial ou registro de produto entra no pacote.
Fronteiras de cache/concorrência: [trilha de estado](prds/0010-uiux-base-0-3/006-estado-e-contratos.md).

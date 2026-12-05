# Prompts copiaveis

## Adotar em um frontend existente

```text
Compare o frontend atual com a API publica de uiux-base. Nao altere backend,
auth, persistencia ou regras de negocio. Instale com npm, importe
uiux-base/styles.css uma vez e substitua apenas primitives, estados e shell que
tenham equivalencia comprovada. Preserve CSS Modules locais das features.
Escreva teste RED para cada comportamento alterado e valide 375, 768, 1024 e
1440px. Nao crie espelho de DTO ou schema Zod sem fronteira runtime real.
```

## Criar uma feature no app consumidor

```text
Crie src/features/<dominio> com componentes, hooks e helpers necessarios. A page
deve apenas orquestrar rota, permissao, dados e composicao. Reuse componentes de
uiux-base. O cliente HTTP pertence a src/services do produto. Comece com teste
de comportamento por role/label, implemente o minimo e rode a suite relevante.
```

## Evoluir a biblioteca

```text
Antes de adicionar uma abstracao a uiux-base, prove repeticao em pelo menos dois
usos ou uma necessidade explicita. Mantenha packages/ui sem negocio e
packages/app-kit sem API/auth reais. Atualize docs, tipos e testes; rode
npm run check, empacote e instale em consumidor temporario antes do PR.
```

## Publicar nova versao

Receita histórica de distribuição; não executar em paralelo ao workflow OIDC.
Para a 0.3.0, seguir exclusivamente o gate e o prompt da
[PRD 010](../prds/0010-uiux-base-0-3/010-publicacao-npm.md).

```text
Confirme versao, SHA e autorizacao de publicacao antes de qualquer gatilho.
Use o workflow OIDC existente, que publica app-kit antes de ui. Valide npm view
e instalacao limpa pelo registry, sem publicacao manual concorrente.
Para 0.3.0, execute somente a PRD 010 e seus gates; Git/CI nao provam npm.
```

## Executar a evolução modular 0.3.0

O [mapa](../prds/0010-uiux-base-0-3/000-mapa-execucao.md), a
[matriz](../prds/0010-uiux-base-0-3/matriz-extracao.md) e os
[prompts 001–010](../prds/0010-uiux-base-0-3/prompts-0-3-001-010.md) definem a
sequência. Comece pela PRD 001; as próximas dependem dos gates anteriores.
O refactor novo da RiegosDev é consumidor futuro e não integra a baseline.

## Selecionar capacidades por projeto

```text
Leia docs/codex-selection.md e docs/catalog-and-recipes.md. A partir do briefing,
identifique público, tarefa, conteúdo, interações, dispositivos e estados.
Escolha só os módulos necessários. Separe comportamento, composição e marca.
Declare props/eventos e o owner de dados/persistência antes de instalar adapters.
Confira dependências e CSS de cada entrada no catálogo; exemplos não são APIs.
Valide teclado, foco, responsividade, estados e bundle pelo impacto da mudança.
Para Next, siga docs/next-consumer.md sem acoplar framework ao core.
```

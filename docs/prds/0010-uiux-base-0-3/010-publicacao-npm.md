# PRD 010 — Publicação npm autorizada

Status: **completed**; publicação e consumo comprovados na
[evidência 010](evidencia-010.md), com registro documental neste checkpoint.
Ambos os pacotes são `latest@0.3.0`. Tag imutável no M autorizado da 009:
`7f36ecd37b4ae4f586238c0219fa8915e866b46b`. Publish run `47498860826`, attempt 3
verde com ambos os envios pulados após verificação; nenhum envio duplicado.
Branch: `codex/uiux-03-010-publish`. Alvo: `main`. Versão publicada: `0.3.0`.

## Contexto e objetivo

Fechar a distribuição npm existente e verificar consumo público. Nenhum deploy
de aplicação ou mudança em consumidores faz parte desta etapa.

## Gate de entrada

009 completed; candidato integrado M com equivalência ao head H revisado,
CI/checks/QA de M verdes e autorização nominal de publicação v0.3.0 no SHA M.

## Escopo e requisitos

- Antes da GitHub Release, conferir autorização vigente, SHA main, 0.3.0, lock,
  CI, tarballs e metadata/dist-tags npm. Se tag não existe, criá-la diretamente
  no SHA M autorizado; se existe, comparar o SHA resolvido (inclusive tag anotada).
  Nunca mover tag ou substituir artefato. Se main avançar, manter o alvo autorizado
  ou obter autorização para outro SHA; avanço não transfere a aprovação.
- publish.yml reage a release:published. A GitHub Release dispara npm:
  não realizar esse gatilho sem autorização nominal satisfeita.
- Workflow OIDC/provenance existente, ordem app-kit depois ui. Não publicar
  manualmente em paralelo, criar token persistente ou iniciar deploy de app.
- Readback por package: metadata/dist-tags, integridade/provenance, relação exata
  0.3.0 e instalação anônima de registry em consumidor temporário. Root/CSS,
  /kanban com peers, /media e tipos como na 009.
- Publicação parcial: registrar o que existe e reconciliar versão, source SHA,
  tarball/integridade e provenance antes de retomar. Aceitar a primeira versão
  publicada só se exatamente aprovada. Divergência bloqueia; não mover tag,
  inventar versão ou sobrescrever. Usar apenas recovery idempotente já revisado
  e contido no workflow congelado em M. Se ele não consegue continuar, bloquear
  e solicitar procedimento separado autorizado; editar main depois não muda o
  checkout da tag nem torna seguro o rerun incondicional do publish antigo.
- Propagação com consultas limitadas: distinguir cache/404 de falha. Reconsulta
  não autoriza republicação. Registrar estado de cada package.

## Testes e critérios de aceite

Workflow + registry independente, instalação limpa anônima, imports/tipos/CSS/
peers e prova da versão. Docs/diff; se recovery exigir alterar script/workflow
fora do candidato congelado, bloquear e preparar procedimento separado autorizado.
Só concluir com ambos os packages
publicados e consumo comprovado, sem inferir isso de CI.
Aplicar a validação transversal e fechamento Git do [mapa](000-mapa-execucao.md).
Aceite requer evidência do comportamento e dos requisitos, não apenas código.

## Riscos e fora do escopo

Tag/npm imutáveis. OIDC negado ou publicação parcial são gates reais.
A autorização posterior de 04/12 para executar todos os slices até a conclusão
cobre a versão 0.3.0 condicionada aos gates. Registrar seu vínculo com o SHA M
verificado; não inferir autorização para outra versão, SHA não validado ou produto.
Preservar outros chats, consumidores, dados, marcas e o refactor excluído.

## Fechamento e próxima PRD

Exceção ao completed pré-merge das fatias de código: esta PRD só recebe completed
depois de ambos os packages publicados e do readback/consumo. O candidato M da
009 já deve estar integrado antes do gatilho. A branch desta PRD serve ao registro
documental pós-publicação: após as provas, commit/PR/review/merge desse fechamento,
mantendo a tag e os artefatos no M autorizado. Se o fechamento documental ocorrer
mais tarde, reportar publicação verificada e fechamento ainda pendente, sem marcar
a trilha concluída. Nunca alterar o candidato/tag para registrar a prova.
Próxima PRD: `not applicable` após publicação, provas e fechamento documental.
Registrar commit/PR/checks/revisão/merge/paridade e limites. Consultar a
[matriz](matriz-extracao.md) e os [prompts](prompts-0-3-001-010.md).

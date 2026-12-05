# PRD 009 — QA e preparo da release 0.3.0

Status: **completed após integrar este checkpoint e validar M**. Implementação,
QA local e revisão concluídas; hooks/CI/paridade e artefato de M são gates de
fechamento. [Evidência](evidencia-009.md).
Branch: `codex/uiux-03-009-release`. Alvo: `main`. Versão planejada: `0.3.0`.

## Contexto e objetivo

Consolidar candidato 0.3.0 instalável e revisado. Preparar versões/artefatos,
sem publicar tag, GitHub Release nem npm.

## Gate de entrada

001–008 completed, integradas e sem findings de regressão abertos.

## Escopo e requisitos

- Snapshot auditável API 0.2.0: root/app-kit, .d.ts, props e quatro exports CSS.
  Consumidores antigos compilam e novas opções são aditivas. Incompatibilidade
  não resolvida bloqueia e requer decisão explícita de escopo/semver.
- Expandir check-package/check-types a subpaths, TS React18/19 sem skipLibCheck,
  consumidores fora do monorepo, root sem peers e Kanban com peers. Sem workspace
  resolver nem --legacy-peer-deps. Import root/app-kit direto e build Vite real.
- CSS agregado/separado e override no Tailwind host sem scan src/reset duplicado.
  App-kit direto preserva seu contrato, sem presumir CSS embutido nesse package.
  Validar kanban.css/media.css só nos consumidores correspondentes e a ausência
  dos estilos opcionais no CSS base; os quatro exports históricos permanecem.
- Medir bundle antes/depois e ausência estrutural de opcionais não importados;
  sem teto arbitrário em KB. Validar Next SSR/client opt-in.
- Aplicar Changesets minor aos dois packages. fixed/linked atuais vazios:
  conferir explicitamente root/ui/app-kit 0.3.0, dependência interna exata e lock.
  Changelog/matriz QA/docs refletem somente o implementado.
- Antes de congelar a tag, definir/testar recovery idempotente no workflow/scripts
  desta PRD, com OIDC existente e fixtures de registry: package já publicado só é
  pulado após prova de versão, source SHA, integridade e provenance aprovados;
  divergência bloqueia. Sem recovery seguro no workflow congelado, a 010 deve
  parar após publicação parcial e exigir procedimento separado autorizado.
- npm run release:check -- v0.3.0 no candidato completo; CI/review do head H.
  Após integrar, identificar SHA M (squash pode mudar SHA), conferir equivalência
  do conteúdo e CI/checks de main antes de autorização/tag pelo M. Tarballs
  identificados por integridade/SHA. Sem tag/release/publish nesta PRD.

## Testes e critérios de aceite

npm ci e release:check completo, contrato de imports/tipos, builds consumidores
React18/19/Vite/Next, QA visual transversal, neutralidade/segredos e source/dist.
Instalar tarballs limpos; registrar evidências/limites/riscos. Workflow verde
não é prova npm. Testar recovery com primeiro package existente/segundo ausente,
ambos existentes corretos e digest/provenance divergentes, sem publicar de verdade.
Nenhum consumidor ativo de outro chat é obrigatório.
Aplicar a validação transversal e fechamento Git do [mapa](000-mapa-execucao.md).
Aceite requer evidência do comportamento e dos requisitos, não apenas código.

## Riscos e fora do escopo

Observação da instalação de dependências do demo na 003: audit atualizado
apontou advisories em cross-spawn (tooling Windows), react-router e transitivas
do lint. Revisar/corrigir versões compatíveis no preparo de release, repetir
audit completo e omit=dev, e registrar o resultado. Isso não constitui prova
de exploração nem muda o escopo dos projetos consumidores.

Read-only atualizado durante006: audit completo12 findings (1critical,2high,
9moderate), incluindo cross-spawn7.0.6 no tooling Windows, Router7.18.4 nos
apps e minimatch10.2.6 na cadeia de lint. O resumo automático da instalação do
workspace mostrou só2high; não representa o audit integral. Query não aparece
nesses advisories. Fontes oficiais: [cross-spawn](https://github.com/moxystudio/node-cross-spawn/security/advisories/GHSA-w3gc-668g-rf8f),
[minimatch](https://github.com/isaacs/minimatch/security/advisories/GHSA-c859-jr93-m5j4),
[Router](https://github.com/remix-run/react-router/security/advisories/GHSA-2rq8-3rm6-2w8f).
Revalidar versões/remediação compatível na009 (cross-spawn latest é major8;
não atualizar major às cegas; avaliar ramo corrigido7.1.1 e requisitos dos pais).
Artefato local TEMP/uiux-006-audit.json; nenhum autofix aplicado na006.

Changesets não alinha automaticamente todos os manifests. Registry não aceita
substituir versão. Gate vermelho bloqueia 010; não contornar assertions/hooks
nem publicar para tentar descobrir incompatibilidade.
Preservar outros chats, consumidores, dados, marcas e o refactor excluído.

## Fechamento e próxima PRD

Após integrar e comprovar, marcar esta PRD `completed` e a [010](010-publicacao-npm.md)
`ready for execution` se os gates estiverem satisfeitos; caso contrário `blocked: <motivo>`.
A autorização npm é gate separado: a 010 segue blocked enquanto ausente.
Registrar commit/PR/checks/revisão/merge/paridade e limites. Consultar a
[matriz](matriz-extracao.md) e os [prompts](prompts-0-3-001-010.md).

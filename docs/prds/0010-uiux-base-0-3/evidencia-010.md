# Evidência 010 — publicação e consumo público 0.3.0

## Resultado e escopo

`uiux-base@0.3.0` e `uiux-base-app-kit@0.3.0` estão publicados como `latest`.
Readback criptográfico e instalação pública anônima foram comprovados separadamente
do workflow. Nenhum projeto de origem, consumidor ativo ou refactor RiegosDev foi
alterado. Não houve deploy de aplicação, operação Supabase/schema ou provider.

A autorização de Daniel para executar todos os slices até a conclusão foi
vinculada ao candidato integrado e validado da 009, versão 0.3.0, antes do gatilho.
O fechamento desta PR é apenas documental. Seu commit posterior em main não muda
a tag, o pacote, o artefato aprovado nem o workflow congelado.

## Identidade imutável aprovada

| Item | Prova |
| --- | --- |
| Repositório | danielriegoor/uiux-base; ID1282588426, owner21334700 |
| Head revisado da009 | dc0f128c22a43f119cb1286387a0d29e72851f8c, [PR #20](https://github.com/danielriegoor/uiux-base/pull/20) |
| Candidato M / gitHead dos dois pacotes | 7f36ecd37b4ae4f586238c0219fa8915e866b46b |
| Tag / Release | [v0.3.0](https://github.com/danielriegoor/uiux-base/releases/tag/v0.3.0), anotada e resolvida em M |
| CI aprovado | [47497943207](https://github.com/danielriegoor/uiux-base/actions/runs/47497943207), attempt1, success |
| Artefato aprovado | 15923656062, ZIP72.964 bytes |
| SHA256 do ZIP | 824b314109bc6061d1b707cb1183cdaa6e842df0bce56426ea65f7208eed724d |
| Publish original | [47498860826](https://github.com/danielriegoor/uiux-base/actions/runs/47498860826), evento release, head=M |

Pin preservado no corpo da Release:

```text
<!-- uiux-release-artifact run=47497943207 attempt=1 artifact=15923656062 sha256=824b314109bc6061d1b707cb1183cdaa6e842df0bce56426ea65f7208eed724d -->
```

Versões UI/app-kit e dependência interna exata: 0.3.0. Preflight anterior ao
gatilho confirmou tag/Release ausentes e ambos os pacotes sem essa versão nos
dois endpoints de metadata; `latest` era0.2.0. Tag enviada com hooks ativos.
Trusted publishing OIDC/provenance no Actions; nenhum publish manual ou token
npm persistente. Credenciais GitHub selecionadas apenas por processo, sem troca
do perfil global usado por outros chats e sem segredo em arquivos versionados.

## Artefatos efetivamente publicados

| Pacote | Bytes tgz | SHA512 |
| --- | ---: | --- |
| uiux-base-app-kit@0.3.0 | 12.128 | 5788fdf4eb5e51922381dbc5eb977ddf8b990ef1a541a1c515f29de5a6a968dff5140f1e4f6de36a36613330fec531d5af506507063f8df011b0af49549dd499 |
| uiux-base@0.3.0 | 59.543 | 30529cde4236c3c777fcac9a21344f3897042f97e290921f90b3afcfe0e3435d6551d5147244d01ef254548a8e95eb4b2c6d827fea2ca1dd5af88273f6fcd9d8 |

O verificador de produção comparou o ZIP aprovado, manifesto, metadata e bytes
canônicos do registry. Confirmou SRI/SHA512, PURL, package/version, gitHead=M,
repository, origem GitHub Actions e dependência interna exata nos dois endpoints.
Verificou os envelopes de publicação npm e SLSA com Sigstore/TUF, cache TUF novo,
issuer/SAN e OIDs Fulcio, amarrando cada pacote ao run e attempt assinados:
app-kit attempt1; UI attempt2. A captura final canônica teve HTTP200 para
metadata, packument, tarballs e attestations, com `latest=0.3.0` em ambos.
Consulta com query usada no diagnóstico de cache não substituiu essa prova.

## Recovery real, sem envio duplicado

| Attempt do mesmo run | Resultado observado | Escrita autorizada realizada |
| --- | --- | --- |
| [1](https://github.com/danielriegoor/uiux-base/actions/runs/47498860826/attempts/1) | npm aceitou app-kit; readback esgotou a janela; UI não foi planejada/enviada | Somente app-kit; intenção imutável15923269310 |
| [2](https://github.com/danielriegoor/uiux-base/actions/runs/47498860826/attempts/2) | app-kit verificado e pulado; npm aceitou UI; readback esgotou a janela | Somente UI; intenção imutável15924227040 |
| [3](https://github.com/danielriegoor/uiux-base/actions/runs/47498860826/attempts/3) | ambos verificados; intenções e envios pulados; job145612950638 success | Nenhuma |

Os primeiros attempts falharam por leitura após envio aceito. O registry retornou
HTTP404 negativo com `Cache-Control: public,max-age=300`; foram observados Age157
e respostas positivas do mesmo recurso fora daquela entrada de cache. A janela
de aproximadamente39s não cobria esse TTL. Aguardou-se propagação e comprovação
canônica de cada pacote antes do rerun do run original. Tag, M e pin não mudaram.
Não foi necessário corrigir o workflow congelado, reenviar pacote ou criar versão.

O gate completo de release passou nos attempts. Na conclusão, as quatro etapas
de intenção/envio estavam explicitamente `skipped`; as verificações de ambos,
source e artefato estavam `success`. Workflow verde não foi usado sozinho como
prova npm. O tempo de convergência do CDN permanece uma limitação operacional
documentada no [procedimento](../../release.md), sem trabalho de runtime pendente
nesta versão.

## Instalação anônima pelo registry

Quatro pastas temporárias externas ao monorepo instalaram **uiux-base@0.3.0 por
nome público**, com app-kit transitivo. Cache novo por cliente, configs npm
vazios, ambiente sem tokens/config herdada e registry npm fixo. Sem alias,
workspace, link, `file:` ou resolução para a árvore local. O manifesto do
artefato aprovado foi usado só como referência de identidade e integridade.

| React/DOM | Peers Kanban | Resultado |
| --- | --- | --- |
| 18.3.1 | ausentes | passou |
| 18.3.1 | instalados | passou |
| 19.3.0 | ausentes | passou |
| 19.3.0 | instalados | passou |

Cada cliente verificou os dois registros do lock: versão, URL pública canônica
e SRI aprovado; os dois package.json instalados continham gitHead=M. Depois
passou as mesmas assertions do harness de pacote: npm ls, ESM root/app-kit e
Media, Kanban quando habilitado, SSR/hydration, TypeScript estrito, build Vite e
CSS agregado/separado. Ausência dos peers opcionais no cliente core foi conferida.
O driver TEMP conservou as assertions do check-package e substituiu somente a
origem de instalação por nomes do registry, acrescentando prova de lock/gitHead.

As provas Next e legado da009 não foram repetidas: os 154 arquivos dist
aprovados/publicados são exatamente os que passaram esses cenários. Isso evita
uma suíte sem novo impacto. O checkpoint documental usa apenas links/diff pelos
hooks; nenhuma nova alteração de comportamento, política, dependência ou build.

## Rastreabilidade, revisão e limites

Evidências locais fora do Git, relativas ao TEMP do usuário:

- `uiux-03-checkpoints/009-main-artifact/7f36ecd37b4a-EEobZC/`: ZIP/manifesto,
  comparison.json e approved-source.json.
- `uiux-03-checkpoints/010-npm-readback/run-47498860826-2-g38rLY/verified-npm.json`:
  prova canônica criptográfica dos dois pacotes, com bundles e metadata.
- `uiux-03-checkpoints/010-publication/`: preflight.json, release-notes.md,
  logs dos attempts e registry-consumers.log, encerrado com exit0 nas quatro matrizes.
- `uiux-03-checkpoints/010-registry-consumers.mjs`: driver temporário de consumo.

Direção/integração Neo pelo principal; pacote/Next/recovery por pleno/sênior
GPT-6.2-sol/high conforme risco, revisão independente sênior GPT-6.2-astra/high,
direção visual Robson GPT-6.2-sol/high. Ownership de código/documentos delimitado;
revisores não alteraram o candidato durante hooks. Revisão do head documental e
CI da PR são o último checkpoint antes de integrar este registro.

Os limites de Radix/Escape durante montagem e do ensaio de gestos sem hardware
físico continuam explícitos na [matriz QA](../../qa-matrix.md). Identidade de
marca, backend e regras de negócio permanecem no consumidor. Blender/3D e o novo
refactor RiegosDev continuam fora da baseline. A próxima ação é adoção seletiva
em outra tarefa, usando [catálogo](../../catalog-and-recipes.md) e
[guia Codex](../../codex-selection.md); nenhum slice seguinte desta trilha.

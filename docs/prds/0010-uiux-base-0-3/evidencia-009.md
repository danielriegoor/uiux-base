# Evidência 009 — candidato 0.3.0

## Identidade e limites

Base integrada da 008: `4cf92af3e24a9610097edf39af38ed61a458c766`, PR #19.
CI main47491630536 success. Alvo exclusivo desta implementação: uiux-base.
Nenhum consumidor, projeto de origem, dado real ou refactor RiegosDev foi alterado.
Esta evidência prepara a distribuição; publicação e readback pertencem à 010.

Changesets minor aplicados aos dois públicos: UI/app-kit0.3.0, dependência
interna exata0.3.0 e root privado0.3.0. Os apps privados passaram a0.1.3 por
propagação; config continua0.1.0. Um único package-lock, npm ci real12.2.3 verde.
Tooling privado usa Node24.15+ e npm12.2.3; runner fixado em24.16.0. CLI local
instalado em LOCALAPPDATA/CodexTools/uiux-release-cli, sem trocar o npm global.

## Compatibilidade e consumo

Fixture escrita a partir do `.d.ts` e dos tarballs públicos0.2.0, primeiro
compilada/executada no baseline React18.3.1/19.3.0. Repetida nos dois tarballs
reais locais0.3.0: TS strict/skipLibCheckfalse, imports root e app-kit direto,
props com genéricos/children/callbacks/ref, controlled/uncontrolled, ESM/SSR e DOM
(campos, disclosure e diálogo). Nenhum símbolo histórico removido.

| API | 0.2.0 | 0.3.0 |
| --- | ---: | ---: |
| Runtime root | 83 | 110 |
| Runtime app-kit | 13 | 15 |
| Declarações root | 132 | 185 |
| Declarações app-kit | 39 | 42 |

Aliases colorTokens/themeTokens/spacingTokens mantêm seus valores e os quatro
caminhos CSS históricos resolvem. Gate de pacote instala quatro consumidores
limpos React18/19, com/sem peers DnD, verifica root/app-kit, Media, SSR/hydration,
tipos, Vite e CSS agregado/separado. Root sem DnD/Media, CSS base sem estilos dos
opcionais. Todos passaram com npm12; ATTW/publint verdes. ESM/Bundler continuam
suportados; exclusões Node10/CJS são históricas, sem nova supressão.

Next externo0.3.0 repetido em nova pasta TEMP, preservando a008: Next16.5.0,
React19.3.1, TypeScript6.0.3. Instalação anônima por arquivos/SRI, build de
produção e tipos estritos verdes. HTML sem JS, hidratação/CSS opt-in e renderer
next/image: 503 controlado exibe fallback; retry200 decodifica e retorna foco.
Os121 arquivos dist UI e33 app-kit dos tgz correspondem aos locais, com SHA512
por caminho para comparação com o artefato de M. Uma primeira build incluiu a
pasta de extração no glob TS; ela foi movida para fora do consumer, e os mesmos
tarballs/tsconfig passaram. Falha original preservada, sem afrouxar o tsconfig.

## Medição e UI final

Sem teto arbitrário. ESM interno alcançável do root, antes de tree shaking e
sem dependências externas: UI36.996→65.622 bytes (soma gzip8.115→14.380);
app-kit18.041→20.729 (gzip4.717→5.376). Não é o payload de uma página consumidora.
CSS agregado28.132→44.918 bytes (gzip5.770→7.922); tokens3.375→9.360,
components24.243→35.045, reset510→510. Novas capacidades e tokens são aditivos.

Closure inicial real do demo final: oito chunks,514.032 bytes/soma gzip153.884,
contra512.460/153.220 na008 e506.365/151.973 na007. O tamanho de um único chunk
não representa a closure. Grafo compilado confirmou início sem opcionais e
isolamento Forms/DnD/Query/Media, catálogo e quatro receitas. O custo das entradas
opcionais não foi atribuído ao bootstrap. Mudanças no Router ficam nos apps.

Smoke final de navegação375/1024/1440 após Router7.18.7: drawer/Sidebar/foco,
receitas, Media→coleções com CSS mantido, filtros q/status e Back/Forward verdes.
Descoberta real adicional: fragmento frio mobile montava o alvo após o navegador
ter tentado encontrá-lo. RED browser375, scrollY0/alvo1028 após2,2s. Adapter
somente no bootstrap do demo aguarda a montagem, confere URL/intent e resolve
sem animação com foco no título; oito testes RED/GREEN e quatro SSR verdes.
GREEN real: scrollY691/alvo337 no viewport812, foco H3. Índice quente funciona.
POP/reload e posição nativa foram preservados nos dois controles do drawer.
Um hash inexistente mantém um único observer até interação/saída, sem acumular
por rota. O core não ganhou roteador nem regra de scroll da aplicação.

## Dependências e ferramentas

Audit inicial12 findings (1critical,2high,9moderate) foi remediado por versões
compatíveis: cross-spawn7.1.2, Router7.18.7, eslint10.16/config-array0.23.7,
typescript-eslint8.74/minimatch11.0.10. Sem override forçado ou major novo do
Router. Audit completo e omitdev zero; npm ci confirmou540 pacotes auditados.
Sigstore5.0.1/TUF5.0.2 são devDeps privadas, ausentes dos packages distribuídos.
Advisories e observação original permanecem na [PRD009](009-qa-e-preparo-release.md).

npm12 mudou o JSON de pack para objeto indexado por nome. Helpers aceitam o
array npm11 e o mapa npm12, exigindo um único arquivo; formato real conferido
com CLI12, com RED/GREEN. O modo --tarballs-dir verifica digest/tamanho/nomes,
lista o próprio tgz e compara seu manifesto (+gitHead) com o source, antes de
instalar cópias daqueles bytes. Fixtures com fonte/teste extra ou arquivo público
ausente são bloqueadas antes de instalar. README/LICENSE exigidos; CHANGELOG
permanece versionado, normalmente excluído por files:[dist]. Ambiente consumidor
usa configs vazios/registry fixo e remove credenciais herdadas sem mudar o pai.
São16 testes Node de empacotamento/consumo, sem instalação remota nos negativos.

## Release e recuperação antes da tag

[Procedimento](../../release.md): CI main com promoção da versão executa
release:check, empacota staging com gitHead=M e valida os bytes em quatro
consumidores antes de upload. Release fixa run/attempt/artifactID/SHA256 do ZIP;
manifesto fixa nomes/versões/M/SHA512 dos tgz. Tag não muda e rebuild não substitui
o artefato. O atalho privado publish:packages foi retirado.

Preflight dos dois antes de PUT. Marcador imutável por pacote antes do envio,
verificado por run/M/digest/attempt; envio incerto anterior permite só readback,
inclusive entre attempts. npm --fetch-retries=0 impede retries PUT internos.
App-kit comprovado precede UI; ambos comprovados fazem zero escritas; divergência
bloqueia. Cada fase reautentica o ZIP pelo pin e extrai em staging novo para
impedir substituição de manifesto+tgz entre o gate e o envio.

36 fixtures Node verdes: ausência, parcial/ambos publicados, digest/identidade/
assinatura/provenance/dep divergentes, propagação, 429/5xx, timeout, rerun e
substituição de bytes. Verificadores mock nas fixtures não são prova criptográfica:
houve também readback real anônimo0.2.0 com TUF fresco/Sigstore, ambos verificados,
e adulteração local da assinatura rejeitada. Dry-run npm12 exclusivamente loopback:
zero escritas, sem prepublishOnly e hashes iguais. ZIP traversal rejeitado.
Actionlint1.7.12 dos workflows verde; nenhum npm publish real nesta PRD.

## Gates e rastreabilidade

Gate integral local release:check v0.3.0 passou: lint, planner19, packageinput16,
release36,235 testes de workspaces, tokens, tipos/builds, quatro consumidores,
publint/ATTW e versões exatas. Após esse gate, o fix frio do demo recebeu validação
focal12/browser e a retirada do atalho é tooling privado. Hooks normais do
candidato final, CI/revisão de H, squash/paridade de M e CI/artefato de main são
gates adicionais de fechamento antes da010. Não usar prova do primeiro candidato
como substituto do head enviado. Sem bypass/cache de aprovação.

O hook também reproduziu uma diferença Windows/Git Bash: GNU tar interpretava
o drive C: como host remoto no teste de inventário. O adapter privado agora usa
o tar nativo do SystemRoot no Windows, e o executável padrão no Linux. Os testes
foram mantidos; a correção vale também para inspeção do tgz aprovado e pack.

Evidências locais: TEMP/uiux-009-{release-check,legacy03,package-input-final,
fragment-red,fragment-green,fragment-build}.log; uiux-03-checkpoints/{009-chunks,
009-package-metrics,robson-009-preview-navigation,robson-009-preview-fragment-cold-green}.json;
009-next-030-cfa87fd2/evidence;009-local-tarballs/dist-sha512.json;
009-recovery-5CH1PJ logs de unit/crypto/dry-run/ZIP/actionlint.

Integração/direção Neo pelo principal, Robson visual GPT-6.2-sol/high, validação
de pacote/Next/recovery GPT-6.2-sol/high e revisão independente sênior
GPT-6.2-astra/high. Provas de produção, npm0.3.0 e instalação pelo registry só
serão registradas após a010. Sem Supabase/schema/provider/deploy de aplicação.

## Fechamento integrado da 009

[PR #20](https://github.com/danielriegoor/uiux-base/pull/20), head revisado
`dc0f128c22a43f119cb1286387a0d29e72851f8c`, integrou o M
`7f36ecd37b4ae4f586238c0219fa8915e866b46b`. Revisão independente sênior
sem bloqueadores nesse head. Hooks normais de commit e push repetiram o gate
integral no candidato final: 243 testes de workspaces, 19 planner, 16 package-input,
36 release, quatro consumidores React18/19 e demais gates de tipos/build/pacote.
Sem bypass. [CI de H](https://github.com/danielriegoor/uiux-base/actions/runs/47497628614)
e [CI de M](https://github.com/danielriegoor/uiux-base/actions/runs/47497943207)
concluídos com sucesso. Árvores H/M iguais, main limpa e branch própria removida
somente após prova de integração.

O CI de M, attempt 1, produziu o artefato `15923656062`, ZIP de 72.964 bytes,
SHA256 `824b314109bc6061d1b707cb1183cdaa6e842df0bce56426ea65f7208eed724d`.
Os tarballs aprovados foram consumidos antes do upload. Comparação local posterior
confirmou os 121 arquivos dist UI e 33 app-kit byte a byte, além de README/LICENSE;
a única adição no manifesto empacotado foi gitHead=M. As provas legado/Next desse
mesmo dist permanecem válidas por impacto. Identidade/ZIP/manifesto conferidos
pelo verificador de produção. A 010 promoveu exatamente esse artefato, conforme
a [evidência de publicação](evidencia-010.md), sem rebuild como entrada do envio.

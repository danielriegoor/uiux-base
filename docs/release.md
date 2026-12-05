# Publicação npm por artefato aprovado

```mermaid
flowchart TD
  H[Head H revisado e CI verde] --> M[Squash M com paridade]
  M --> C[CI main: release check e pack de M]
  C --> A[Quatro consumidores dos bytes aprovados]
  A --> P[Pin run/attempt/artifact/digest]
  P --> T[Tag imutável v0.3.0 em M e Release]
  T --> V[Gate completo e preflight dos dois pacotes]
  V --> K[Intenção app-kit, envio único, readback]
  K --> U[Intenção UI, envio único, readback]
  U --> R[Registry independente e instalação anônima]
  R --> D[Fechamento documental sem mover a tag]
```

O CI de um push para main com mudança de versão estável executa o gate integral e empacota o SHA desse push. O build do commit M e a validação dos consumidores precedem o upload. O caminho do artefato é `$RUNNER_TEMP/uiux-release-approved`.

```bash
npm run release:check -- "$RELEASE_TAG"
node scripts/release-artifact.mjs   "$RUNNER_TEMP/uiux-release-approved" "$RELEASE_TAG"   "$RUNNER_TEMP/uiux-release-npm/node_modules/npm/bin/npm-cli.js"
npm run check:package -- --tarballs-dir "$RUNNER_TEMP/uiux-release-approved"
```

O pack usa npm 12.2.3 e Node 24.16.0 no runner. O staging recebe dist, README, LICENSE e os arquivos locais de package. O pacote mantém `files: ["dist"]` e a única adição ao manifesto interno é `gitHead: M`. O pack e a leitura do manifesto interno conferem nomes, versão, dependência interna e SHA-512. O artefato contém `release-manifest.json` e os dois tarballs instalados pelos consumidores. Seu manifesto registra repositório, ID, SHA, tag, CI run/attempt e os nomes, versões, tamanhos e hashes dos arquivos.

## Pin da promoção

O resumo do CI fornece a linha a copiar no corpo da GitHub Release, após aprovar M e os bytes. Exemplo de formato, com valores fictícios.

```text
<!-- uiux-release-artifact run=123 attempt=1 artifact=456 sha256=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef -->
```

O evento `release:published` fixa o pin para o run. O workflow confere checkout, tag, workflow SHA e repositório, e consulta o run/attempt do CI e o artefato via GitHub API. Exige CI correto em push da main, concluído com sucesso, head M, ID, nome, digest e validade do artefato. Confere tamanho e SHA-256 do ZIP, admite exatamente três nomes conhecidos, lê os tarballs sem extração arbitrária e limita os tamanhos pelo manifesto e pelo arquivo compactado. Cada fase de plano/envio relê o ZIP retido pelo digest do evento e extrai em outro staging; o envio confere ainda o SHA-512 do tarball selecionado. O workflow mantém o gate integral `release:check` antes das etapas de publicação. Os bytes desse rebuild não são a entrada do publish.

O fluxo oficial usa somente a GitHub Release com OIDC. O atalho privado anterior `publish:packages` foi retirado nesta integração. A verificação usa Sigstore 5.0.1 e TUF 5.0.2 privados da raiz, com cache TUF temporário novo e chaves `npm:attestations`. Confere o tarball público e `dist.integrity`, PURL, package/version, `gitHead`, repo e dependência interna, envelope de publicação npm e envelope SLSA. Confere issuer/SAN de GitHub Actions e os OIDs Fulcio de origem, build, evento e invocation para amarrar os recibos ao run original e a um attempt válido.

## Recuperação

Preflight consulta os dois pacotes antes de autorizar qualquer envio. A ausência exige packument válido do pacote conhecido sem a versão e GET da versão com HTTP 404. Visibilidade divergente, propagação ou erro do registry dão consultas limitadas. Metadados, URLs, hashes ou identidade divergentes bloqueiam. A UI existente sem app-kit validado bloqueia. Ambos válidos pulam a publicação, e app-kit comprovado com UI ainda ausente reserva apenas UI.

Cada nova escrita recebe uma intenção imutável do GitHub Actions por run, M, pacote e digest antes da execução de npm. O passo de publicação confere o recibo recém-criado no mesmo attempt e o conteúdo da intenção. Se houver intencão anterior e a versão não estiver verificável, o rerun usa apenas GET para reconciliar. Uma interrupção entre reservar e enviar pode exigir recuperação autorizada separadamente, pois a ausência no registry não prova que não houve envio. O pipeline conserva o run original e não recria o pin ou a tag. Preserve o artefato aprovado e os artefatos de intenção durante a janela de recuperação.

```bash
npm publish /caminho/ao/aprovado.tgz --access public --provenance   --fetch-retries=0 --fetch-timeout=35000 --registry=https://registry.npmjs.org
```

O envio de app-kit precisa de readback confirmado para a etapa UI. Timeout, HTTP 409 ou erro de resposta usam apenas readback limitado após a chamada. A desativação de retries do cliente npm evita PUT repetido. Os dist-tags são verificados no readback da 010.

## Evidência anterior à publicação

- `node --test scripts/release-*.test.mjs` no checkout: 36 casos, inclusive dois attempts, origem rejeitada, hash/assinatura divergentes e política de ausência. Logs `worktree-focals.log`, `recovery-red.log` e `registry-red.log`.
- `actionlint` 1.7.12 confirmou os dois workflows. Log `actionlint-final.log`.
- Duas publicações npm12 em dry-run para um registry exclusivamente loopback registraram zero escritas. A sentinela prepublishOnly não foi chamada e o hash dos bytes existentes permaneceu igual. Log `pack-dry-run.log`.
- O teste de ZIP abriu apenas nomes esperados e rejeitou traversal. Log `archive-proof.log`.
- O readback 0.2.0 verificou os dois pacotes públicos com as chaves TUF atuais, corroborou a provenance do CI original e rejeitou a alteração local da assinatura em ambos. Log `public-020-readback.log`.
- Testes locais e readback histórico não declaram 0.3.0 publicada. A 010 depende do artefato de M, da autorização e do readback externo do candidato.

## Publicação 0.3.0 comprovada

A [release v0.3.0](https://github.com/danielriegoor/uiux-base/releases/tag/v0.3.0)
fixa o M `7f36ecd37b4ae4f586238c0219fa8915e866b46b` e o artefato
`15923656062` do CI `47497943207`, attempt 1. Ambos os pacotes são
`latest@0.3.0`, com bytes, integridade, source e provenance verificados; quatro
consumidores instalaram anonimamente os nomes públicos. A
[evidência 010](prds/0010-uiux-base-0-3/evidencia-010.md) registra os hashes e provas.

O recovery congelado foi exercitado no
[run original](https://github.com/danielriegoor/uiux-base/actions/runs/47498860826):
attempt 1 publicou só app-kit; attempt 2 verificou/pulou app-kit e publicou só UI;
attempt 3 verificou ambos, pulou os dois envios e terminou verde. Os dois primeiros
attempts falharam no readback após envio aceito: HTTP 404 negativo em cache do
registry, com `max-age=300`, sobreviveu à janela limitada de consulta. Nenhum
pacote foi reenviado. Depois da propagação, URLs canônicas, tarballs e attestations
responderam corretamente. A janela operacional não garante convergência imediata
do CDN; futuras releases podem avaliar sua observabilidade/espera em outra mudança.
Não editar o workflow da tag publicada para resolver essa limitação.

Fontes: [Trusted Publishing npm](https://docs.npmjs.com/trusted-publishers/), [verificação npm](https://docs.npmjs.com/viewing-package-provenance/), [publicação de tarballs](https://github.com/npm/cli/blob/v12.2.3/docs/lib/content/commands/npm-publish.md), [Sigstore/TUF](https://github.com/sigstore/sigstore-js/tree/main/packages/tuf), [OID Fulcio](https://github.com/sigstore/fulcio/blob/main/docs/oid-info.md), [artefatos GitHub](https://docs.github.com/en/rest/actions/artifacts), [reruns GitHub](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs).

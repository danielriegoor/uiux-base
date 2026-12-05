# Checkpoint 003 — formulários e overlays

Referência: 04/12/2026. Branch `codex/uiux-03-003-forms`.
Base: `54c0eaaca74618e4012c2cf6282899588522ad7d`, PR #13; CI main verde.

## Implementação

PasswordInput encaminha ref e props nativas, sem guardar uma cópia do valor.
Field fornece IDs/ARIA para o controle com required/disabled/invalid/pending;
FieldGroup mantém a marcação anterior. Slots novos suportam markup rico no
SSR com div por padrão; o adapter legado mantém p. Nenhuma clonagem de wrapper.

Dialog/Dropdown/Select recebem getFallbackFocus opt-in. Radix tenta o gatilho
primeiro; o fallback só atua quando o foco cai no body ou elemento desconectado,
respeitando preventDefault do consumidor. Nenhum lock global foi adicionado.
RHF/Zod são dependências somente do demo, carregado em rota lazy. Uso público:
[formulários e overlays](../../forms-and-overlays.md).

## RED/GREEN e integração

- PasswordInput: valor/ref/autocomplete/ARIA preservados, toggle acessível sem
  submit e disabled. Field: IDs únicos, descrições combinadas, estados e overrides.
- Três reproduções causais de foco no body após remover gatilho de Dialog,
  Dropdown e Select; GREEN com destino lógico. Escape de menu aninhado mantém
  diálogo, e callbacks/default Radix preservam precedência.
- SSR rico teve RED real: parser HTML fechava p antes de ul/div, deixando três
  IDREFs com texto vazio. GREEN após wrappers corretos, com legado preservado.
- 35 testes focais em 9 arquivos verdes; typecheck e ESLint do core verdes.
  RED do export público ausente e GREEN dos três testes de compatibilidade.
  Build UI e typecheck demo integrados verdes antes do QA em navegador.
- Demo: seis testes focais verdes, incluindo formulário inválido com RHF/Zod,
  ausência de submit ao revelar senha, interrupção local, retorno stale ignorado,
  rascunho preservado e campos bloqueados enquanto a simulação está pendente.
  Dois smokes axe (formulário inválido e diálogo) sem violações automatizadas;
  contraste desabilitado somente no jsdom e medido separadamente no navegador.
  Lint e tipos do laboratório verdes. CTA admite crescimento por conteúdo.

## Seleção de validação

`check:impact -- --plan` seleciona full porque o manifest do demo e o lock
mudaram para a receita RHF/Zod. Sem dependências desses adapters nos packages
públicos. O gate completo é exigido neste caso por dependências, não por rotina.
Os commits documentais mantêm seleção docs-only de diff e links.

## Browser e checkpoint final

Chrome: seis viewports sem overflow global/main/form; em 320px o CTA tem duas
linhas contidas em 64px. Axe com contraste habilitado: zero violações no form
claro/escuro (16 regras aprovadas em cada) e diálogo (14). Contraste de erro
4.80/5.53:1 e status 17.87/16.96:1. Tooltip transferível com hit-test real e
Escape por teclado; foco e diálogo externo preservados. Medição aguarda o fim
da transição de cor: estados intermediários não são tratados como tema estável.

Zoom nativo Chrome Settings 100%→200% em perfil descartável: viewport
1440x900→720x450, DPR 1→2, sem CSS zoom. Em 720x310, modal mede 278px com
400px de conteúdo: wheel interno e fundo travado. Stack pronto: locks
0→1→2→1→2→1→2→1→0, com retorno de foco em Select/Menu/diálogo interno,
gatilho externo e destino lógico após sua remoção. Senha/ARIA/alvo44px corretos.

Runtime `adb964ca8f324033d4bfb2eca6ab8567c70dbb5c`: pre-commit e pre-push
full verdes: 96 testes React em 29 arquivos +12 do planner, lint/tipos/build,
tarballs React18/19, publint e ATTW. Demo compilado também foi medido por rede:
FormsLab e chunk dos adapters não carregam em `/components`; entram ao navegar
para `/patterns/forms`. Nenhuma dependência RHF/Zod nos manifests públicos.

JSON, drivers e PNGs finais `003-browser`, `003-zoom-native`, `003-loading` e
`003-layer-race` ficam no temp `uiux-03-checkpoints`; sem assets reais no Git.
PR/checks/merge/paridade constam no ledger e no GitHub. Sem dispositivo físico.

## Limite herdado comprovado: Escape durante a montagem

Não confundir papel visível com camada já interativa. Uma corrida do Radix
entre registro do layer e listener de Escape pode fechar pai+filho quando a
tecla chega durante a abertura. Comparação alternada de fixtures idênticas com
React18.3.1 e Radix idêntico (Dialog1.1.23/Select2.3.7/Menu2.1.24,
DismissableLayer1.1.19): Escape real imediatamente ao papel ficar visível fechou
ambos em Select10/18 e Menu14/18 na **002**, Select9/18 e Menu7/18 na **003**.
Amostra determinística na inserção reproduziu 5/5 nas duas; após foco efetivo
e dois frames, 3/3 por controle nas duas mantiveram o pai, lock1 e foco no trigger.
As contagens não estimam incidência em uso real nem demonstram melhora.

A reprodução original e a comparação permanecem no temp, inclusive
`003-layer-race-first.json`. O código novo de fallback atua no fechamento,
não modifica o registro das camadas. O fluxo normal foi validado quando o
popup assume o foco. A corrida herdada continua como limite conhecido para
acompanhamento upstream; não foi ocultada por remover teste ou trocar assertions,
nem foi introduzido um segundo registry/lock concorrente nesta fatia.

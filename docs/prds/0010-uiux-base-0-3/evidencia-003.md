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

O fechamento registra os resultados finais de navegador, hooks, revisão e CI
no ledger. A existência dos primeiros testes verdes não encerra a fatia.

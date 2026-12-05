# PRD 008 — Catálogo e receitas de seleção

Status: **completed**. PR #19 integrada em `4cf92af3e24a9610097edf39af38ed61a458c766`.
Hooks normais, revisão do head, CI PR/main, paridade e limpeza comprovados.
[Evidência](evidencia-008.md).
Branch: `codex/uiux-03-008-catalog`. Alvo: `main`. Versão planejada: `0.3.0`.

## Contexto e objetivo

Permitir que humano ou Codex selecione capacidades por briefing, sem impor
identidade de nicho nem instalar todas as integrações.

## Gate de entrada

007 completed; inventário dos exports implementados disponível.

## Escopo e requisitos

- Catálogo por capacidade: quando usar/evitar, props/eventos, dependências,
  acessibilidade, carregamento medido e exemplos. Distinguir disponível,
  experimental e receita; não anunciar funcionalidades ainda não implementadas.
- Receitas operacional/comercial/editorial/tecnológica cruzadas com tema neutro,
  modern e marcas sintéticas. Negócio não vira tema global.
- Compor Container/Section/SectionHeading/CardGrid/FAQ/Stepper/mídia com primitives;
  só exportar abstração se existir repetição real ou requisito explícito.
- Starter segue app pequeno; demo ganha rotas de receitas. Landing não substitui
  a primeira tela. Conteúdo essencial informativo permanece disponível no SSR.
- Guia Codex: briefing/público/tarefa -> módulos -> contratos -> deps -> QA.
  Documentação/prompts, sem SDK, tool calls, telemetria ou automação externa.
- Receita Next opt-in instalada por tarball fora do workspace, client/server,
  CSS e renderer next/image fornecido pelo consumidor via API genérica.
  Não converter core para Next nem publicar adapter Next nesta versão.
- Refactor novo RiegosDev fora de exemplos/gates; Blender só nota futura.

## Testes e critérios de aceite

Receitas com fixtures neutras e duas marcas; trocar tema sem reescrever
comportamento. Comparar catálogo com exports reais; browser responsivo,
links, Next SSR/client, tipos/build e npm run check:impact.
Aplicar a validação transversal e fechamento Git do [mapa](000-mapa-execucao.md).
Aceite requer evidência do comportamento e dos requisitos, não apenas código.

## Riscos e fora do escopo

Scaffold/dependência transitiva não prova uso. Evitar demo monolítica, contagens
duplicadas e template que fixe estética por nicho. Sem projeto real como gate.
Preservar outros chats, consumidores, dados, marcas e o refactor excluído.

## Fechamento e próxima PRD

Após integrar e comprovar, marcar esta PRD `completed` e a [009](009-qa-e-preparo-release.md)
`ready for execution` se os gates estiverem satisfeitos; caso contrário `blocked: <motivo>`.
Registrar commit/PR/checks/revisão/merge/paridade e limites. Consultar a
[matriz](matriz-extracao.md) e os [prompts](prompts-0-3-001-010.md).

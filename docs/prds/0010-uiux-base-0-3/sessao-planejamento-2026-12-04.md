# Sessão 2026-12-04 — planejamento uiux-base 0.3.0

## Escopo autorizado

Criar matriz, arquitetura e sequência executável da 0.3.0 e fechar o Git do
planejamento: commit, push, PR contra main, revisão e merge. Implementação e
publicação npm ficam para etapas futuras; manifests permanecem em 0.2.0.

## Trabalho e decisões

- Mapa, matriz, dez PRDs e prompts de execução.
- Dois packages públicos, direção ui -> app-kit, compatibilidade root/CSS e
  módulos opt-in; engines/adapters de produto fora do core obrigatório.
- Legacy preservado, modern opt-in, tokens funcionais, Card por conteúdo e
  host de portal; testes de StrictMode, estado stale, foco e clipping.
- Refactor novo RiegosDev na LP Store não é fonte nem gate; consumidor futuro.
  Blender/3D apenas hipótese experimental, sem adoção de assets/modelos.
- GitHub Release dispara npm por OIDC; autorização de publicação antes do gatilho.
- Nenhuma edição em código, versões, lockfile, workflows ou repositórios de origem.

## Validação e continuidade

Revisão técnica por Neo e visual por Robson aprovadas, sem findings pendentes;
16 Markdown, 69 links locais, dez branches e git diff --check verificados.
`npm run check` local passou: lint, tokens, tipos, 45 testes em 17 arquivos,
builds, tarballs/React 18–19/ESM, publint e verificação de tipos ESM. A limitação
CommonJS continua documentada pelo gate existente; não é suporte CJS novo.
CI da PR executa o mesmo gate e deve passar antes do merge. Nenhuma ferramenta instalada.
Não alegar QA runtime nova com este planejamento. Próxima: PRD 001.

O resultado Git/CI/paridade consta na PR e no fechamento do chat; o estado
completed de uma fatia funcional exige sua execução posterior.

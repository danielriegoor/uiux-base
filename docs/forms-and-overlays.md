# Formulários e overlays

PasswordInput recebe props de input, encaminha ref ao input nativo e preserva
name, value/defaultValue, autoComplete, id e ARIA. O toggle mostra/oculta o valor
sem submetê-lo; showLabel/hideLabel permitem ajustar o nome da ação. Geração,
política de senha, login e recuperação pertencem ao produto consumidor.

Field recebe label, description, error, required, disabled, invalid e pending.
Seu renderControl fornece getControlProps: aplique o resultado diretamente ao
controle nativo ou ao componente que o encaminha. Isso liga IDs de label/ajuda/
erro/status e combina aria-describedby preexistente. pendingMessage descreve o
trabalho em curso; pending é estado informativo e não decide por si só a política
de bloqueio de interação. ARIA explícita do controle mantém precedência.

FieldGroup preserva o contrato anterior: hint, children, htmlFor e renderControl
continuam aceitos. Children não é clonado nem tem attrs injetados em wrappers.
Na composição manual, FieldLabel, FieldDescription e FieldError são elementos
semânticos com props HTML; fornecer htmlFor/id e aria-describedby é tarefa de
quem monta essa composição.

Description/Error novos usam div por padrão para aceitar listas e blocos no
HTML do SSR. `as="p"` serve a conteúdo de parágrafo. FieldGroup mantém os
parágrafos legados; não transforma sua API de hint/error string em markup rico.

React Hook Form e Zod estão declarados somente no demo. O laboratório
`/patterns/forms` mostra registro, validação na fronteira e mensagens sem exigir
resolver, provider, schema ou SDK para importar o pacote. O exemplo usa dados
sintéticos e não envia senha, credencial ou formulário a serviço externo.
Interromper a simulação ignora seu resultado antigo na UI; em um adapter real,
AbortSignal não confirma rollback de um efeito que o servidor já confirmou.

Dialog, Select, Menu e Tooltip continuam baseados em Radix. O host do ThemeScope
preserva tokens e camadas. As travas de scroll são compostas pelo Radix; não
adicione efeitos concorrentes atribuindo body.style.overflow. Feche o overlay
interno e aguarde a restauração de foco antes de interagir com o externo.

DialogContent, SelectContent e DropdownMenuContent oferecem getFallbackFocus
opt-in para um destino lógico se o gatilho tiver sido desmontado. O fallback
não deve tirar o foco de uma ação externa que o usuário acabou de escolher;
callbacks onCloseAutoFocus existentes continuam sendo respeitados. O destino
deve estar conectado, visível e permitir focus; não retorne body como solução.

Há uma corrida herdada do Radix se Escape chegar durante a montagem, antes de
o popup receber foco: pai e filho podem fechar juntos. Ela foi reproduzida
antes e depois desta fatia com as mesmas dependências. O fluxo com foco pronto
fecha uma camada por vez; [reprodução e limite](prds/0010-uiux-base-0-3/evidencia-003.md).

O diálogo limita altura a 100dvh menos margens, com scroll local. Conteúdo longo
e ações quebráveis devem continuar acessíveis em viewport baixo e zoom. Tooltip
complementa o nome da ação; instruções essenciais e erros ficam visíveis no
formulário, inclusive em telas de toque. Estado visual não valida autorização.

Para ações com rótulos longos, a composição deve permitir crescimento vertical:
por exemplo `style={{ height: "auto", minHeight: 44, paddingBlock: 8 }}`. O demo
usa altura automática, largura limitada e quebra normal para provar várias
linhas. Os tamanhos legados do Button permanecem disponíveis.

# Meu Chinês — ponte de estudos com ChatGPT (4.41)

A integração é manual e voluntária. Não instala um conector ChatGPT nem dá ao ChatGPT acesso direto ao banco. Nenhuma regra Firebase foi alterada; a autenticação e a união do estado existentes continuam responsáveis pela sincronização.

## Uso

1. Em Configurações > Backup > Estudar com ChatGPT, exporte `meu-chines-contexto.json`. Revise antes de compartilhar: contém o currículo, a aula de foco, progresso, práticas do dia, vocabulário em aprendizagem, erros do curso e sessões complementares recentes. Não contém credenciais, notas pessoais, áudios ou o backup inteiro.
2. Envie o contexto ao ChatGPT. Peça uma aula complementar à aula de foco, um exercício por vez, corrigindo antes de continuar. Não peça para marcar aulas concluídas ou alterar o currículo.
3. Ao final, peça o JSON abaixo, com o ID real da aula do contexto e um ID único por sessão. Use uma data local válida, habilidades efetivamente praticadas, duração real e resultados avaliados. Para conversa sem avaliação, use total=0 e correct=0.
4. Cole o JSON em Registrar sessão, verifique a confirmação e confirme. O registro fica no histórico complementar, é salvo no dispositivo e entra na sincronização normal se houver login. Não modifica conclusão, provas, pontuações internas nem palavras conhecidas.

```json
{"schema":"meu-chines-chat-result-v1","id":"chat-20260101-exemplo","date":"2026-01-01","lessonId":"perguntas","skills":["gramatica","conversacao"],"correct":4,"total":5,"minutes":15}
```

O campo skills aceita gramatica, vocabulario, leitura, escrita, escuta, conversacao e tons. O ID da sessão não deve ser reutilizado em outra aula, e dados extras são rejeitados.

## Plano de estudos

A trilha vigente é a lista de aulas do app e as práticas diárias de 10, 15 ou 30 minutos; o plano fixo de 42 dias foi aposentado na 4.40. Os campos legados permanecem no backup. Use a duração que cabe no dia e associe a prática externa às tarefas do app, marcando-as apenas quando realizadas. Resultados complementares não equivalem a uma prova HSK.

## Teste

`node --test tests/chat-bridge.test.cjs`

Testes de unidade com dados fictícios: exportação mínima, confirmação, validação, deduplicação, persistência, união de históricos e falha de armazenamento. A sincronização real requer uma sessão Firebase autorizada. Este recurso não acrescenta um serviço remoto ou chave secreta. Acesso Firebase efetivo e teste de ponta a ponta em dispositivo com login ainda são necessários antes da publicação.

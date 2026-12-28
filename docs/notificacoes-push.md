# Meu Chinês — notificações push (candidata, não publicada)
 
## Componentes
- Configurações recolhíveis, por conta/aparelho; opt-in explícito; horários locais, dias, silêncio e teste.
- Serviço web FCM integrado ao mesmo service worker da PWA. Permissão do navegador e conexão à internet são necessárias.
- Cloud Functions autenticadas: cadastro, revogação, teste; agendador de cinco em cinco minutos consulta o documento existente `users/{uid}/chines/data`, sem editá-lo. O catálogo deriva do currículo da versão 4.50.
- O registro do dispositivo é identificado pelo hash do token; dados de envio são reservados em transação para evitar repetir em execuções concorrentes. Não reenvia falha transitória depois de uma reserva (preferência por não duplicar); tokens inválidos/sem atualização por 45 dias são removidos. Um token diferente por aparelho recebe lembretes próprios.
- A seção não altera o estado de estudos ou as regras atuais do Firebase.
 
## Bloqueio de implantação
O projeto existente `meu-projeto-de-saude` está no Spark. Funções agendadas precisam do Blaze (possíveis cobranças; não ativar sem autorização). Não implantar este branch na produção antes da validação abaixo. O Firebase Cloud Messaging em si não substitui o agendador.
 
## Antes de implantar
1. Confirmar autorização específica para plano/custos ou selecionar um servidor de agendamento já provisionado e autorizado.
2. Verificar **regras efetivas** de Firestore: coleção raiz `mcPushDevicesV1/{id}` tem de negar leitura/escrita do cliente, inclusive por regras recursivas existentes. Não substituir regras de VivaBem ou outros apps. O Admin SDK escreve apenas nessa coleção, lê somente o documento existente de progresso por UID e envia FCM. Revisar permissões IAM e impor limites de custo e abuso antes de produção.
3. Em Cloud Messaging, habilitar a API HTTP v1 e Web Push; gerar/selecionar chave VAPID do projeto. Passar SOMENTE a chave pública em `MC_WEB_VAPID_PUBLIC_KEY` no deploy. Não instalar credenciais privadas no repositório ou navegador.
4. Instalar dependências oficiais e revisar lockfile, executar teste local e emulador das funções autenticadas e Firestore; validar regra de negação, UID, cadastro/revogação, expiração e intervalo em dispositivo de teste.
5. Implantar somente o código de funções isolado utilizando `npx -y firebase-tools@latest deploy --project meu-projeto-de-saude --config firebase.notifications.json --only functions:meu-chines-notifications`. Não implantar firestores/rules de outros apps.
6. Usar origin GitHub Pages permitido, conta de teste, versão candidata e chave pública correta; testar Chrome Android em primeiro plano, segundo plano e PWA fechada, silenciamento, troca de conta e logout, FCM inválido e repetição do job. Confirmar entrega no telefone de teste; a aceitação pelo FCM não garante entrega.
7. Só então integrar o branch ao main e conferir GitHub Pages, incluindo atualizações do service worker. Reverter se houver regressão.
 
## Limitações
Dados offline que ainda não sincronizaram podem ocasionar aviso obsoleto. A janela de cinco minutos e as políticas do navegador/rede podem atrasar ou impedir a entrega. A fila do dia respeita as marcações salvas; se não foi criada, o servidor estima a partir do currículo e do histórico. Lembretes de prova incluem hoje/amanhã; última prova mensal substitui semanal. A lógica do catálogo precisa ser regenerada quando houver mudanças de currículo. A validação em ambiente real de FCM e o controle IAM/rules estão pendentes.

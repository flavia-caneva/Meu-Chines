# Alternativa gratuita para Meu Chinês — implantação
Esta variante substitui o transporte FCM/Cloud Functions por Web Push nativo + Cloudflare Workers/D1 Free e conserva Firebase Spark e GitHub Pages. Não precisa de credencial, regras, token de autenticação ou acesso administrativo do Firebase. Infraestrutura Worker/D1 Free provisionada; versão candidata com URL configurada.
 
## Privacidade e funcionamento
- A partir do progresso real após cada sincronização, o app calcula apenas os textos dos avisos para o dia e envia esses textos, horários, preferências e inscrição Web Push ao Worker. Não transmite e-mail, UID, senha, token Firebase, gravações, histórico ou dados dos outros aplicativos. A inscrição fica associada a uma chave aleatória por conta/aparelho, cujo hash é armazenado no Worker. Os textos são criptografados pelo protocolo Web Push durante a entrega.
- No primeiro cadastro, um código aleatório privado de ativação limita quem registra dispositivos. O servidor só aceita endpoint FCM HTTPS do Chrome, impede duplicar a inscrição e limita dez dispositivos; desativa inscrição no logout. O código de ativação não é salvo no navegador.
- Quando o app não sincronizou no dia, o Worker envia apenas o aviso geral (se o resumo diário estiver habilitado); não afirma conhecer a lista de pendências. Isso evita tratar como atuais dados de dias anteriores. Se uma tarefa for concluída em outro dispositivo/ChatGPT no mesmo dia enquanto o app estiver fechado, a projeção poderá ficar desatualizada até a próxima sincronização. Nenhum serviço externo consulta o Firebase. Limitação deliberada de privacidade.
- A agenda roda a cada cinco minutos, com tolerância de dez minutos; execução atrasada, aparelho offline, permissão bloqueada ou limites gratuitos podem impedir entrega. Após 45 dias sem atualização, o cadastro expira.
- Deduplicação: reserva atômica por versão na D1 antes de enviar (sem retry de falhas transitórias para evitar duplicatas), uma vez por tipo/data/aparelho. As notificações são específicas para Chrome/Android, não garantidas nos demais navegadores.
 
## Etapas necessárias (conta gratuita)
1. Entrar/criar conta Cloudflare e confirmar Workers Free e D1 Free, sem plano pago. Não vincular cartão nem habilitar cobrança. Confirmar limites de consumo.
2. Criar D1 com schema.sql, criar Worker usando worker.mjs e vincular D1 como DB. Configurar cron de cinco em cinco minutos. Manter limite de dez dispositivos e verificar CPU/kV quotas.
3. Executar provision.cjs em ambiente privado; cadastrar VAPID_PRIVATE_JWK, VAPID_PUBLIC_KEY, INVITE_HASH e VAPID_SUBJECT (URL HTTPS ou mailto de contato aprovado) no painel. Nunca publicar o arquivo privado. O código de ativação permanece privado.
4. Configurar a URL HTTPS real em notifications-free-config.js. As chaves administrativas e código não podem ser inseridos nesse arquivo.
5. Testar Worker e D1 reais, verificação de convite, operações, limite, duplicidade, CORS e envio efetivo em um dispositivo Chrome Android autorizado. Testar conta distinta, logout e atualização de progresso. Verificar orçamento/limites. Só depois publicar GitHub Pages.
 
## Testes locais
64 testes passaram, incluindo cinco novos para agendamento, silêncio, stale data, restrição de endpoint, decriptação independente RFC 8291 e reserva no SQLite. Não equivalem a entrega real ou testes D1/Cloudflare/Android.
 
A proposta original do Blaze é mantida apenas como referência na história do branch; nenhuma Cloud Function deve ser implantada nesta variante.

## Validação de lançamento
- Página isolada `/Meu-Chines/qa-notificacoes/` publicada com autorização; conexão CORS confirmada no navegador. A titular confirmou recebimento real de Web Push no Android. A inscrição de QA usa dados sintéticos e horários desativados; não utiliza Firebase.
- Teste externo automatizado no GitHub Actions retornou Cloudflare 1010 e não comprovou os demais endpoints; não foi contornado. Testes locais incluem projeção real, isolamento do cliente e cache offline. Agendamento configurado no painel; o recebimento agendado de cada tipo e isolamento de múltiplas contas em produção ainda não foram demonstrados. Ativação é opt-in, por aparelho, e requer código privado.
- Nenhuma credencial Firebase nem código de ativação no GitHub. Nenhum plano pago habilitado. O fluxo Firebase/Cloud Functions documentado anteriormente fica inativo.

# Meu Chinês 4.67 — continuação da auditoria

Base: 6be39cc02e64595e7981b269340a379dc18e57a7 (4.66). Sem migração de esquema, alteração de dados reais ou mudança de estilo.

## Conteúdo
Nove registros foram conferidos individualmente no 汉典 (ZDIC). As leituras e definições selecionadas, fontes, data e linhas anteriores estão no [lote 2](revisao-lexical-2027-01-01-lote2.json). Foram preenchidas duas lacunas e adicionadas três notas pedagógicas. Não se validaram todos os sentidos, formas tradicionais, etimologias, traços ou fala. Restam 108 caracteres sem tradução e 6.442 traduções de referência automática, além de outros registros que requerem revisão contextual. Os registros e posições do curso foram mantidos.

## Segurança e integridade
- O cliente isola chaves por conta e rejeita estado inválido; transação da nuvem verifica a identidade durante a leitura e antes de gravar.
- Falha de sincronização não deve declarar uma gravação local bem-sucedida se a versão em memória não coincide com a cópia persistida. A falha não sobrescreve a cópia existente.
- A integração privada confirmou conectividade e existência de progresso na nuvem, sem modificação de dados.
- Não há firestore.rules ou arquivo de regras do Storage de produção neste repositório. O Firebase atende outros aplicativos do mesmo projeto; não criar ou implantar um conjunto global de regras por suposição. Auditar no console, com acesso de leitura autorizado, as regras vigentes, incluindo privilégios por UID, caminhos do app, serviço de integração e regras de Storage se utilizado. Usar emulador ou projeto isolado com contas sintéticas antes de qualquer alteração. Não foi realizado teste de invasão contra a base real.

## Offline
A versão nova não deve ser ativada se o download de um componente essencial falhar, conservando a versão anterior. O pacote opcional tenta preparar novamente quando a conexão volta; detalhes já armazenados são migrados, índice antigo não. Primeira visita ainda exige rede; busca online, nuvem e voz do dispositivo podem depender de conectividade. O teste Chromium usa viewport móvel e Firebase simulado; não equivale a Android físico ou transação Firestore de produção.

## Testes
121 testes de regressão locais + scripts Hanzi e navegação concluídos. O teste em Chromium roda no CI com Firebase simulado; o executável local não está instalado de forma funcional. Durante o teste não são usadas credenciais reais.

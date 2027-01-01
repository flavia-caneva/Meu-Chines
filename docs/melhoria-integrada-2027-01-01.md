# Meu Chinês 4.66 — funcionalidade, orientação e manutenção

Base confirmada: b7c96b46c2ac281db9b9d4089f88f27a2b30e231 (4.65). As seis áreas de navegação, aparência, IDs e progresso foram preservados.

- Orientador: lacuna por alvo, não por habilidade inteira; blocos estimados pela quantidade de evidências distintas (e duração quando registrada em sessão complementar), não pelo simples registro de uma atividade. Não é medição real de tempo de tela nem nota de pronúncia.
- Palavras: exatas primeiro; semelhantes explícitas e expansão opcional. Classificação tonal preservada, sem esconder o acervo. Rótulo acessível e abertura da ficha por teclado.
- Local/nuvem: aviso quando não foi possível gravar a cópia local, inclusive depois de uma transação confirmada; estado em memória mantido para exportação, sem alteração ao esquema ou regras do Firebase.
- Offline: pré-cache do núcleo, pacotes grandes preparados posteriormente; pacotes já baixados são reaproveitados. A primeira visita precisa de internet até terminar o armazenamento. Índice da biblioteca versionado; detalhes já guardados migrados. Quando uma fonte de pacote mudar, também atualizar o identificador de cache.
- CI: execução em push principal e PRs para main, além de manter os branches anteriores; proteção obrigatória de branch depende do painel de administração.

## Lote lexical — cinco registros de referência de busca
As acepções portuguesas foram reescritas com consulta individual dos verbetes abaixo em 01/01/2027. O campo de origem original foi mantido; não é validação de todas as acepções, exemplos, etimologias, traços ou fonética.

- 尚 — advérbio de continuidade, verbo valorizar, costume: https://zdic.net/hans/%E5%B0%9A
- 晌 — meio-dia/intervalo: https://www.mdbg.net/chinese/dictionary?cdqchc=%E6%99%8C
- 裳 — cháng e shang neutro, veste inferior/roupa: https://zdic.net/hans/%E8%A3%B3
- 闷 — contraste mèn/mēn: https://zdic.net/hans/%E9%97%B7
- 焖 — cozimento lento: https://www.mdbg.net/chinese/dictionary?cdqchc=%E9%97%B7

O inventário foi regenerado sem promover as traduções automáticas restantes. A revisão exaustiva de milhares de traduções não foi concluída. As regras de produção do Firebase, custos reais, latência em Android e qualidade acústica não foram auditados no dispositivo real.

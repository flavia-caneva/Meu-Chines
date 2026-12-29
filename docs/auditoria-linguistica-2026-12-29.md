# Auditoria linguística integrada — 29/12/2026 (etapa 2)

## Resultado
Base de trabalho: a22bf37b1c5d3bdb29c5143cabf454e438af5363.
Inventário reproduzível de 8.105 caracteres, 214 radicais e 5.636 registros de palavras (incluindo cursos, ponte e complementos após inicialização). São registros, não necessariamente palavras únicas. 29 notas de contexto no total (24 novas, cinco anteriores), cobrindo 28 caracteres do índice e uma palavra composta (可以). 41 registros de palavras têm hanzi correspondente a nota existente; isso **não** valida todas suas acepções.

### Correções e melhorias
- Novas notas de contexto: 行、重、长、乐、着、了、的、地、得、看、会、能、可以、不、没、两、二、个、你、您、土、士、未、末.
- Sete definições do índice (embutido e externo) ampliadas: 行、着、了、的、看、会、没; leitura rara hàng de 行 explicitada com exemplo lexical. A fonte e o contexto estão na nota associada; não foi promovido o status de traduções automáticas por lote.
- Exemplos próprios com pinyin, tradução PT-BR e botão para ouvir a frase completa através da voz já existente do aparelho; não é gravação de fala humana e não foi feita validação acústica.
- Nenhuma alteração nas regras de estudo, IDs, níveis HSK, progresso ou CSS. Cache principal versionado.

### Pendências reais
- 291 grupos de 694 caracteres com definição portuguesa inteira idêntica (candidatos, não erros comprovados); 600 caracteres com múltiplas leituras; 110 sem definição PT; 6.446 traduções de referência automática; 97 sem radical registrado e 97 sem número de traços registrado.
- 3 grupos de verbetes de vocabulário exatamente duplicados (6 registros). Não removidos para preservar posições/origens curriculares. Nenhum registro de palavra com campo zh, pinyin ou pt vazio.
- Revisão semântica individual dos demais verbetes, classificação gramatical ampla, etimologias, ordem real de traços, pronúncia acústica e naturalidade de todos os exemplos ainda pendentes; não se marcou a base inteira como revisada.

## Controle individual
[Inventário JSON](auditoria-linguistica-inventario.json) contém flags por registro, grupos de tradução idêntica e fontes de cada nota. Reproduzir com `node scripts/auditoria-linguistica.cjs > docs/auditoria-linguistica-inventario.json`. As flags não representam aprovação de todas as acepções; fontes de cada nota também aparecem no aplicativo.

## Validação técnica
83/83 testes automatizados aprovados antes da publicação, incluindo regressões de pinyin, busca, fichas, isolamento e desempenho funcional do cache, integridade do índice, inventário reproduzível e novas definições. Scripts passaram em `node --check`. Não foi feita validação visual em Android, escuta de áudio por falante humano nem auditoria linguística exaustiva. 

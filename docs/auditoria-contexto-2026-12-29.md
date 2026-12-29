# Auditoria de contexto e links — 29/12/2026

## Escopo e achados
- Base de referência: commit 84fe1d16f5ee997027076d30d9a0216e0ecaf745.
- Índice embutido: 8.105 caracteres, todos com hanzi único, 214 radicais. Os testes confirmam a igualdade do índice embutido com o JSON externo.
- Agrupamento por definição portuguesa inteira, após trim e minúsculas, ignorando definições vazias: 291 grupos com definição idêntica (694 caracteres). São candidatos à revisão semântica, não uma contagem de erros ou sinônimos confirmados. Exemplos: 也 e 亦 tinham ambos apenas "também".
- A ligação anterior passava somente o índice numérico de registro. Não foi demonstrada uma troca real de fichas na versão original; o risco de um índice desatualizado foi eliminado passando o hanzi do cartão e resolvendo-o na Biblioteca pelo mapa exato, separado por tipo (caractere/radical). Se a identidade não existir, não abre uma ficha diferente.
- Notas contextuais por identidade exata adicionadas para 也, 亦, 还, 又, 再. Exibidas nos resultados e nas fichas; exemplos originais em hanzi, pinyin e português. As notas indicam registro e frequência qualitativa, não valores medidos em corpus. A nota de 还 explicita a acepção hái, distinta de huán.
- Não alteramos traduções-base, níveis HSK, dados de estudo, chaves de progresso, favoritos ou CSS. Cache principal atualizado e módulo de biblioteca versionado; cache de detalhes opcional preservado.
- As demais entradas não foram validadas individualmente nem marcadas como revisadas.

## Fontes consultadas
- **也**: [Gramática – LibreTexts](https://human.libretexts.org/Under_Construction/Purgatory/CHN101_Elementary_Mandarin_I_Textbook/Lesson_1%3A_First_Contact/Lesson_1_Grammar%3A_The_Adverb__%28ye%29); [Gramática – Chingram (Universidade Palacký)](https://chingram.upol.cz/grammar/the-adverb-hai-%E8%BF%98-%E9%82%84-expressing-relation-and-time).
- **亦**: [Dicionário do Ministério da Educação de Taiwan](https://dict.concised.moe.edu.tw/dictView.jsp?ID=40503&q=1); [ZiziReader – uso literário](https://zizireader.com/grammar/yi-also/).
- **还**: [Gramática – Chingram (Universidade Palacký)](https://chingram.upol.cz/grammar/the-adverb-hai-%E8%BF%98-%E9%82%84-expressing-relation-and-time); [Gramática – LibreTexts](https://human.libretexts.org/Bookshelves/Languages/Chinese/CHN102_Elementary_Mandarin_II_Textbook/04%3A_Family/4.06%3A_Lesson_3_Grammar_-_Expressing_and_also_with__%28hai%29).
- **又**: [LingQ – repetição no passado e futuro](https://www.lingq.com/en/grammar-resource/chinese/repeated-actions-past-future/).
- **再**: [LingQ – repetição no passado e futuro](https://www.lingq.com/en/grammar-resource/chinese/repeated-actions-past-future/).

## Testes antes da publicação
- `node --test tests/*.test.cjs`: 81 de 81 aprovados, incluindo todos os testes existentes e três novos testes de contexto, resolução de hanzi com um índice intencionalmente errado e ficha de Palavras sem gravação de progresso.
- `node --check`: scripts inline do HTML, biblioteca e service worker válidos.
- Teste de integração Chromium não executado: a instalação local não possui o binário funcional. A navegação real no aplicativo publicado e a apresentação visual em Android ainda precisam de verificação.

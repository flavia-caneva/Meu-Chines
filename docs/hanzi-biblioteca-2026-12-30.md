# Atualização de Biblioteca e Hanzi — versão para revisão

Base: cc333c0333c9dee02c8023d697c5d3094f3c28e6 (main). Não publicar antes de autorização.

- A pasta mapa reaproveita o conteúdo de radicais, pecinhas, quebra-cabeça e famílias fonéticas, sem apagar as implementações, dados ou chaves anteriores.
- Novo índice recolhível com seis tópicos didáticos, 6 exemplos de posição, 4 de composição, 3 pares reversíveis, 4 palavras com 学 e 9 desafios. A coleção é inicial, não cobertura completa dos HSK.
- As novas respostas têm revisão local por conta, sem interferir na nota do curso, histórico de aulas ou marcação de tarefas. Não há sincronização nova para estes exercícios.
- A Biblioteca tem cinco entradas. Gramática e pronúncia encaminham para os recursos existentes. Dicas pessoais, anotações, áudio, edições e exclusões de dicas fixas permanecem no mesmo lugar. Atalhos não duplicam as fichas originais.
- Palavras e Biblioteca de caracteres apontam para a estrutura e a consulta por hanzi; os Estudos de hoje oferecem prática opcional sem aumentar a duração planejada.
- Cache do PWA atualizado para incluir o módulo e os detalhes.

## Referências consultadas

- UCL Institute of Education: [radicais e posições, caderno GCSE](https://ci.ioe.ac.uk/wp-content/uploads/2021/04/GCSE.OTH_.aqa-gcse-vocabulary-and-grammar-booklet-1.AL_.Frank-Fan.EXM_.GC_.MEP10MEP11.pdf).
- Duke University: [posições de 阝](https://web.duke.edu/chinesesoc/character/lessons/pdf/Lesson08.pdf).
- CC-CEDICT via MDBG: [牛奶/奶牛](https://www.mdbg.net/chinese/dictionary?page=worddict&wdqb=cow&wdrst=1), [山火](https://www.mdbg.net/chinese/dictionary?page=worddict&wdqb=shanhuo&wdrst=0), [蜂蜜](https://www.mdbg.net/chinese/dictionary?wdqb=%E8%9C%82%E8%9C%9C), [蜜蜂](https://www.mdbg.net/chinese/dictionary?wdqb=%E8%9C%9C%E8%9C%82), [大学/学校](https://www.mdbg.net/chinese/dictionary?wdqb=%E6%89%80), [同学](https://www.mdbg.net/chinese/dictionary?wdqb=%E5%90%8C%E5%AD%A6).
- Dados internos e fontes da biblioteca: hanzi-fontes.txt. Não foi feita auditoria etimológica da base completa. Os exemplos gráficos e mnemônicos não são apresentados como etimologias comprovadas.

## Testes

- `node --test tests/*.test.cjs`: 95/95 aprovados (inclui 4 testes novos).
- Scripts JS inline e módulo novo com verificação de sintaxe.
- `git diff --check`: sem erros de espaços.
- Teste de navegador com contas fictícias: bloqueado localmente porque /usr/bin/chromium aponta para um executável ausente. Ainda é necessária verificação real das telas, toque, áudio e modo offline no navegador/Android.

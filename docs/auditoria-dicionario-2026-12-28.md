# Auditoria bilingue — 28/12/2026

Base: commit 15970d3dfc186a2f733eefdd1ec764181d0bb562. Referência de consulta: John Whitlam e Vitoria Davies, Dicionário Português-Chinês Chinês-Português, PDF de 236 páginas fornecido pela usuária. O PDF não é distribuído nem incluído no projeto.

## Cruzamento por forma chinesa exata

Extração por estrutura tipográfica do PDF: páginas 126–235 (cabeçalhos de caracteres em fonte SimSun >=11 pt; itens cujo primeiro segmento é hanzi em SimSun, seguido de pinyin em itálico e significado em romano); páginas 14–104 (primeiro equivalente chinês isolado após pinyin em linhas com lema português em negrito >=9,5 pt). Desduplicação pela sequência de hanzi; não se computou ocorrência como substring, nem índice de radicais ou exemplos soltos. Extração conservadora: quebras de linha, variantes e subentradas podem reduzir o total. 4.827 formas no sentido chinês-português, 3.024 no sentido inverso, 5.269 na união. Correspondência de forma não equivale a validação de leitura ou de todos os sentidos.

| Escopo (formas únicas) | Base | Encontradas | Cobertura |
|---|---:|---:|---:|
| HSK 1 | 150 | 145 | 96,7% |
| HSK 2 | 150 | 140 | 93,3% |
| HSK 3 | 299 | 250 | 83,6% |
| HSK 4 | 588 | 378 | 64,3% |
| HSK 5 | 1298 | 573 | 44,1% |
| HSK 6 | 2500 | 336 | 13,4% |
| Preparação avançada (itens marcados mcBridge, não lista oficial) | 71 | 9 | 12,7% |
| Vocabulário antes dos complementos automáticos | 5030 | 1823 | 36,2% |
| Dicionário de palavras, com complementos | 5582 | 2195 | 39,3% |
| Biblioteca de caracteres | 8105 | 1498 | 18,5% |

As 5.621 fichas do dicionário de palavras incluem leituras/entradas repetidas; a contagem acima é de 5.582 grafias distintas. HSK 7–9 é trilha didática e não se atribuem listas individuais fictícias. Consulte o [programa oficial](https://www.chinesetest.cn/HSK/7-9?lang=en).

## Correções individuais

95 linhas de caracteres ajustadas; 84 traduções anteriormente de referência automática tiveram seus principais sentidos examinados individualmente e foram reescritas em português. 11 linhas de gramática ou leituras múltiplas mantêm seu status prévio (não promovidas). Também reformuladas as duas traduções curriculares de 受伤 e 消毒; esta última distingue desinfecção de esterilização no contexto técnico. Mantidos os níveis, grafias, ordem de fichas, IDs, metas e dados de progresso; sem mudança visual. A busca tem os mesmos recursos.

Exemplos: 姜 gengibre, 浪 onda (não disjuntor), 泵 bomba, 键 tecla, 锡 estanho (o PDF dá latão: fonte moderna prevalece). Para 上, 们, 过, 地 e 得 foram consultadas as páginas 196, 179, 155 e 140–141 do PDF. As explicações foram reexpressas; não se importaram verbetes nem exemplos integrais. Para consulta independente, [CC-CEDICT/MDBG](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) (CC BY-SA 4.0), em especial [锡](https://www.mdbg.net/chinese/dictionary?wdqb=%E9%94%A1), [浪](https://www.mdbg.net/chinese/dictionary?cdqchid=%E6%B5%AA&popup=1), [姜](https://www.mdbg.net/chinese/dictionary?cdqchid=%E5%A7%9C&popup=1), [受伤](https://www.mdbg.net/chinese/dictionary?wdqb=%E5%8F%97%E4%BC%A4) e [消毒](https://www.hsk.guide/dictionary/%E6%B6%88%E6%AF%92-xiaodu). Não se incorporaram entradas CC-CEDICT integrais.

Caracteres com promoção nesta etapa: 云、木、厅、玉、付、印、汁、曲、竹、守、孙、投、杏、拔、拨、雨、肥、闸、闹、挠、拼、柿、砖、泵、临、罚、鬼、食、奖、疯、姜、炸、洋、恼、祝、误、陡、蚕、唇、缺、债、胶、粉、烤、烟、浪、聋、移、偷、售、停、减、烹、剪、巢、琴、握、葬、葱、掌、锈、鹅、筋、童、湖、湿、滑、蒜、碰、蛾、罪、锡、键、鼠、煤、叠、旗、潮、憎、餐、鲸、霜、蟹、镍. Caracteres ajustados sem promoção: 上、们、过、地、得、行、重、长、还、只、泥.

Cobertura PT: 7993/8105, sendo 6558 referências automáticas, 112 sem definição. As demais entradas têm status anteriores ou da revisão pontual. Não há alegação de revisão lexicográfica integral; correspondências restantes exigem revisão por leitura e sentido. O aviso de referência não revisada é mantido.

## Validação

8 testes locais de dicionário aprovados, incluindo correspondência integral entre índice JSON e índice embutido, acesso aos níveis, busca pinyin/hanzi/português, caracteres e partículas, regressão de correções, contagens e retorno das fichas. Cache principal atualizado, sem alterar dados locais. Não foi executado teste ponta a ponta no dispositivo da usuária.

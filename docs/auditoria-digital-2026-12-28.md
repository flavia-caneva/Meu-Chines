# Auditoria digital complementar — Meu Chinês 4.56, 28/12/2026

Preserva o trabalho das versões anteriores, incluindo Taranov e Whitlam/Davies. Base: commit 018b6cbb7c396ebbf4b822240e28fef09510b5a5. O cruzamento foi feito com os arquivos das fontes abaixo efetivamente baixados. Preservados hanzi, índices, IDs, metas curriculares e armazenamento; sem CSS novo.

## Fontes e termos de uso

- CC-CEDICT: arquivo MDBG cedict_1_0_ts_utf-8_mdbg.zip, cabeçalho 2026-12-28T09:15:13Z, 125.680 entradas declaradas, 121.902 grafias simplificadas distintas extraídas; [fonte e licença](https://www.mdbg.net/chinese/dictionary?page=cc-cedict), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Os novos sentidos em português que derivam dessa consulta são disponibilizados sob a mesma licença, com atribuição a CC-CEDICT e seus colaboradores (e a CEDICT, Paul Andrew Denisowski); não se inclui o arquivo inteiro.
- Unicode Unihan: [arquivo Unihan.zip](https://www.unicode.org/Public/UCD/latest/ucd/Unihan.zip), cabeçalho Unicode 18.0, 2026-07-31. Consulta às propriedades kMandarin e kDefinition. [Documentação](https://www.unicode.org/reports/tr38/). Atribuição e [licença Unicode](https://www.unicode.org/license.txt).
- Wikcionário em português, extraído por Kaikki/Wiktextract, [base chinesa](https://kaikki.org/ptwiktionary/Chin%C3%AAs/index.html) (dump 2026-12-01): 3.187 registros, 2.767 formas, 2.305 formas com alguma glosa não vazia. [Licença descrita pelo projeto](https://kaikki.org/dictionary/), CC BY-SA/GFDL. Comparação de glosas, não importação de texto integral. Tatu Ylonen, Wiktextract, LREC 2022.
- Complementos consultados: [汉典 垏](https://zdic.net/hant/%E5%9E%8F), [Chinese Text Project 滧](https://ctext.org/dictionary.pl?char=%E6%BB%A7&if=gb), [Ministério da Educação 瓦](https://dict.revised.moe.edu.tw/dictView.jsp?ID=11342&word=%3D%E7%93%A6), [考量](https://dict.revised.moe.edu.tw/dictView.jsp?ID=76939&word=%E8%80%83%E9%87%8F), [汉典 夯](https://zdic.net/hans/%E5%A4%AF).
- O programa oficial HSK 3.0 foi localizado, mas o download do PDF retornou HTTP 503 nesta tentativa. Não foram reclassificadas as palavras por nível.

## Cruzamento integral antes das correções

Método: ler fichas da aplicação com a mesma montagem utilizada nos testes; identificar forma simplificada exata no CC-CEDICT; comparar ao menos uma leitura tonal após converter pinyin numérico para marcas, normalizar Unicode, espaços, hífens e apóstrofos (preservando distinção ü/u e tom). Unihan kMandarin é usado adicionalmente para caracteres isolados. Glosas PT: correspondência textual exata de um fragmento normalizado por acentos e pontuação, não equivalência semântica nem validação de todas as acepções.

| Escopo | Total | Fonte encontrada | Pelo menos uma leitura concordante |
|---|---:|---:|---:|
| Fichas de palavras (CC-CEDICT) | 5636 | 5607 | 5584 |
| Grafias distintas das fichas | 5597 | 5568 | — |
| Caracteres (CC-CEDICT) | 8105 | 7784 | — |
| Caracteres (Unihan kMandarin; união com CC-CEDICT para leitura) | 8105 | 8105 | 8090 |

23 fichas sem concordância exata de leitura e 15 caracteres sem concordância exata. Muitas diferenças consistem em sandhi (一, 不), tom neutro ou variantes (泄露, 小姐, 后面, 客人), portanto não são erros automáticos. 29 fichas sem forma exata no CC-CEDICT incluem frases e padrões gramaticais úteis; não se excluíram. A palavra 考量 foi corrigida na aula avançada para kǎoliáng, com o sentido de ponderar/considerar, conferido no CC-CEDICT e dicionário do Ministério da Educação. As demais divergências ficam para verificação contextual, sem mudança em massa.

Kaikki fornece glosas em português para 348 fichas (342 grafias) e 185 caracteres; correspondência exata de ao menos um fragmento de definição em 189 fichas e 98 caracteres. Entre as 6558 referências automáticas anteriores: 6345 têm forma no CC-CEDICT, todas têm leitura no Unihan, apenas 47 têm glosas diretas no Kaikki. Esses números são indicadores de cobertura, não uma aprovação das traduções.

## Revisão individual desta etapa

114 caracteres examinados individualmente com CC-CEDICT e Unihan (ou fontes complementares quando necessário): 112 antigos registros de referência, com sentido reescrito em PT-BR, e 2 lacunas preenchidas. O status manual significa revisão dos sentidos principais, não exaustão de usos históricos. As definições foram redigidas em português próprio; por exemplo 帆 = vela de embarcação, 仑 = organizar, 尺 = unidade chinesa aproximada de um terço de metro, 叭 = onomatopeia de ruído súbito. As novas leituras foram conservadas/expandidas quando fundamentadas (屯 zhūn, 夯 bèn, 轧 gá, 凹 wā, 仔 zī). A correção de 滧 distingue leitura yáo e variante xiào; 垏 preenche lacuna. 

A lista exata dos 114 caracteres para rastreabilidade, na ordem de revisão (fontes principais acima): 匕、刁、亏、乞、川、夕、勺、凡、亡、丫、尸、弓、卫、刃、叉、乡、丰、丐、艺、歹、尤、巨、屯、戈、互、瓦、曰、贝、夭、仁、仆、仇、币、仍、仅、爪、父、仑、凶、乏、仓、匀、乌、勾、凤、亢、忆、订、户、冗、讥、尺、允、邓、幻、刊、击、巧、卉、甘、艾、古、厉、夯、灭、轧、占、凸、归、旦、叶、叮、田、叭、央、兄、叽、叩、另、叹、皿、凹、囚、矢、禾、丘、仗、仙、仪、仔、斥、匆、犯、饥、帆、赤、村、杉、哀、埃、萤、铝、靴、暇、尻、圬、钋、钚、氦、锂、锕、睨、垏、滧.

Antes/depois:
- 7993 → 7995 caracteres com definição.
- 6558 → 6446 referências automáticas ainda não revisadas individualmente.
- 112 → 110 sem definição.
- 229 → 343 linhas com status manual.
- 8105 caracteres e 214 radicais inalterados; 5636 fichas de palavras inalteradas em quantidade.

11 testes de dicionário passaram localmente, incluindo contagens, igualdade do índice JSON/embutido, busca tonal e sem tons, novas leituras, HSK 1–9, preservação de níveis, filtros, favoritos e navegação simulada. Cache principal v89. Sem teste do dispositivo pessoal da usuária. Não se declara a revisão integral concluída.

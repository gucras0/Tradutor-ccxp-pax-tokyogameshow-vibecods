# Línguas da fronteira do Brasil no Tradutor

Pedido do Gustavo (16/12/2026), depois das línguas indígenas do
Brasil: adicionar o resto das línguas da fronteira do Brasil.

## Vizinhos e escopo

Os 10 vizinhos são Guiana Francesa (França), Suriname, Guiana,
Venezuela, Colômbia, Peru, Bolívia, Paraguai, Argentina e Uruguai.

O catálogo embutido traz **116 línguas da fronteira**
(`assets/linguas-fronteira-brasil.js`), 108 novas no catálogo, que
foi de 489 para **597** línguas embutidas. Entram:

- Oficiais dos vizinhos: francês, neerlandês, inglês, espanhol,
  guarani, quíchua e aimará.
- Crioulos e línguas de contato: sranan tongo, saramacano, crioulo
  maroon oriental (ndyuka/aukan), kwinti, hindustâni caribenho
  (sarnami), crioulo guianense e crioulo guianense francês,
  plautdietsch menonita.
- Línguas indígenas e regionais transfronteiriças ou dos vizinhos:
  lokono, akurio, sikiana, patamona, warao, wayuu, barí, yukpa,
  puinave, sáliba, piapoco, achagua, guahibo, cuiba, pumé, arhuaco,
  chimila, tunebo/uwa, emberá, woun meu, inga, camsá, cofán, siona,
  secoya, waorani, záparo, achuar-shiwiar, shuar, candoshi-shapra,
  awajún, wampis, shipibo-conibo, machiguenga, nomatsiguenga,
  yanesha, harakmbut, cashibo-cacataibo, isconahua, amahuaca,
  yaminahua, sharanahua, yora, ese ejja, variedades de quíchua e
  aimará, chipaya, uru, araona, cavineño, tacana, reyesano,
  tsimané, movima, mojeño-ignaciano, mojeño-trinitario, baure,
  paunaka, sirionó, yuqui, chácobo, itonama, leco, guarayu, ayoreo,
  chamacoco/ishir, enxet, enlhet, angaité, sanapaná, toba-maskoy,
  guaná, aché, pai tavytera, nivaclé, maká, toba qom, mocoví,
  pilagá, wichí, chorote e tapieté.
- Línguas de sinais venezuelana, colombiana, peruana, boliviana,
  paraguaia, argentina e uruguaia.

A busca aceita nome, apelido, país e "fronteira" (ex.: `sranan`,
`suriname`, `paraguai`, `ayoreo`, `sinais uruguai`), sem acento.

## O que não é fingido

- **Não é o inventário completo** de todas as línguas faladas nos
  países vizinhos, que são centenas. A Colômbia reconhece mais de 60
  línguas de grupos étnicos nos seus territórios; a Constituição da
  Bolívia lista 36 línguas indígenas oficiais além do espanhol; o
  Paraguai tem espanhol e guarani oficiais e cerca de 19 outras
  línguas indígenas. O resto entra pelo catálogo ISO 639-3 inteiro
  preguiçoso (7.322) e pelo campo livre.
- **Portuñol** (fronteira Brasil–Uruguai) e **jopará**
  (guarani–espanhol no Paraguai) são variedades de contato sem código
  ISO próprio na tabela local: entram pelo campo livre com o nome,
  sem código oficial fingido.
- "Suporte" é catálogo offline, busca, código âncora no prompt da IA
  da pessoa e glossário/referência que ela subir. **Qualidade sem
  revisão de falante NÃO PROVADA**, em especial nas línguas indígenas
  e crioulas. Quem decide sentido e termo é falante/comunidade.
- Códigos conferidos contra `assets/data/iso639-3-mundo.tsv` (SIL ISO
  639-3) pelo teste `tests/linguas-fronteira-brasil.test.mjs`.

## Fontes consultadas

- Línguas do Suriname (neerlandês oficial; sranan tongo língua
  franca; saramacano, aukan/ndyuka e outras maroons) —
  https://suriname-languages.sil.org/
- Línguas do Paraguai (espanhol e guarani oficiais; ayoreo,
  chamacoco, enxet, nivaclé, maká e outras indígenas) —
  https://minorityrights.org/country/paraguay/
- Línguas da Bolívia (espanhol e 36 línguas indígenas oficiais na
  Constituição de 2009) — https://minorityrights.org/country/bolivia/

Campo no Moto G15 e revisão por falante de qualquer uma delas:
**NÃO PROVADOS**.

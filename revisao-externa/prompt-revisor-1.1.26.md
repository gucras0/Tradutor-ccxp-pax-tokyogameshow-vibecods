# Revisão Tradutor 1.1.26 — só os 4 arquivos que faltaram

Cole isto inteiro no revisor novo. Não precisa copiar código no celular: as partes já vão por link, cada uma abaixo de 7,6 KB (o revisor anterior truncava em ~10 KB) e com linha real `L<numero>|`.

---

Você vai revisar 4 arquivos do Tradutor 1.1.26 (site estático GitHub Pages, JS no navegador, sem servidor). `validar.html` e `sw.js` já foram lidos inteiros sem achados — não reabra.
Leia as 48 partes abaixo, na ordem. Cada parte começa com `PARTE <n> | <arquivo> | linhas <a>-<b>`. Se uma parte não abrir ou truncar, diga o número e pare — não comente o que não leu.
No fim responda: inventário lido sim/não por arquivo; achados Q-001... só com arquivo+linha+cenário que quebra+correção mínima; sem linha vista, sem achado; o que já existe, com linha.
Foco: traduzir qualquer documento com chave de qualquer empresa (inclusive desconhecida/OpenAI-compatível), juramentada/documental sem mentir (sem fé pública TPIC, Lei 14.195/2021; hash = integridade, não acerto), línguas ISO 639-3/pivô, não quebrar aparelho (memória/checkpoint/retomar), prompt injection no documento, KISS, Android.
Manifesto 1.1.26 (confira se bater; se não bater, diga):

| arquivo | bytes | linhas | sha256 |
|---|---:|---:|---|
| index.html | 10509 | 100 | 73a987085d3fcfcca17e0accabc50c72cd657970eacad3b84d7f03b24bc4a760 |
| assets/providers.js | 17107 | 170 | 0a7e2aebab77153fe752e9309e46dea2792169f34a2c81abc0ec6f0f6b7bedf4 |
| assets/api.js | 174456 | 2800 | ecb999b5e099851f9e826d1c1b9d98690aee2e3395201d9a5c5d7dbe9183ebcb |
| assets/basico.js | 90141 | 1460 | 5b0e24eb2ee217caf1c4c8d34da1da61918bff436182cc56f6ad06e185e5220f |

Partes:
1. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-001-index.html-L1-51.txt
2. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-002-index.html-L52-100.txt
3. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-003-assets_providers.js-L1-38.txt
4. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-004-assets_providers.js-L39-132.txt
5. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-005-assets_providers.js-L133-170.txt
6. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-006-assets_api.js-L1-124.txt
7. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-007-assets_api.js-L125-233.txt
8. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-008-assets_api.js-L234-341.txt
9. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-009-assets_api.js-L342-462.txt
10. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-010-assets_api.js-L463-546.txt
11. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-011-assets_api.js-L547-613.txt
12. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-012-assets_api.js-L614-724.txt
13. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-013-assets_api.js-L725-821.txt
14. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-014-assets_api.js-L822-925.txt
15. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-015-assets_api.js-L926-1038.txt
16. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-016-assets_api.js-L1039-1172.txt
17. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-017-assets_api.js-L1173-1319.txt
18. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-018-assets_api.js-L1320-1420.txt
19. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-019-assets_api.js-L1421-1533.txt
20. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-020-assets_api.js-L1534-1645.txt
21. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-021-assets_api.js-L1646-1748.txt
22. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-022-assets_api.js-L1749-1833.txt
23. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-023-assets_api.js-L1834-1907.txt
24. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-024-assets_api.js-L1908-2004.txt
25. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-025-assets_api.js-L2005-2100.txt
26. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-026-assets_api.js-L2101-2197.txt
27. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-027-assets_api.js-L2198-2276.txt
28. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-028-assets_api.js-L2277-2375.txt
29. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-029-assets_api.js-L2376-2460.txt
30. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-030-assets_api.js-L2461-2551.txt
31. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-031-assets_api.js-L2552-2658.txt
32. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-032-assets_api.js-L2659-2763.txt
33. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-033-assets_api.js-L2764-2800.txt
34. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-034-assets_basico.js-L1-109.txt
35. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-035-assets_basico.js-L110-235.txt
36. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-036-assets_basico.js-L236-348.txt
37. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-037-assets_basico.js-L349-437.txt
38. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-038-assets_basico.js-L438-548.txt
39. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-039-assets_basico.js-L549-665.txt
40. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-040-assets_basico.js-L666-767.txt
41. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-041-assets_basico.js-L768-878.txt
42. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-042-assets_basico.js-L879-979.txt
43. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-043-assets_basico.js-L980-1091.txt
44. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-044-assets_basico.js-L1092-1206.txt
45. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-045-assets_basico.js-L1207-1283.txt
46. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-046-assets_basico.js-L1284-1367.txt
47. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-047-assets_basico.js-L1368-1455.txt
48. https://raw.githubusercontent.com/gucras0/Tradutor-ccxp-pax-tokyogameshow-vibecods/revisao-1.1.26/revisao-externa/partes/parte-048-assets_basico.js-L1456-1460.txt

Quando terminar de ler, escreva o inventário e os achados. Teste decide, consenso não é votação.

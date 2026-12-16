# Línguas indígenas do Brasil no Tradutor

Pedido do Gustavo (16/12/2026): suporte à língua do cacique Raoni e às
outras línguas indígenas do Brasil.

## A língua do cacique Raoni

O povo do cacique Raoni é o povo mebêngôkre-kayapó. A língua é o
**mebêngôkre** (também chamada kayapó/caiapó), ISO 639-3 **`txu`**,
família Jê (tronco Macro-Jê), falada pelos kayapó e xikrin no norte do
Mato Grosso e no Pará. No Tradutor ela é buscável por `kayapó`,
`caiapó`, `mebêngôkre`, `xikrin` e `raoni`, e entra no prompt da IA
como `kayapó (mebêngôkre) (txu)` — o código é a âncora.

## Quantas são, e quantas estão embutidas

- O **Censo Demográfico 2022 (IBGE)**, na divulgação de etnias e
  línguas indígenas, contou **391 etnias, povos ou grupos** e **295
  línguas indígenas** faladas ou utilizadas nos domicílios. As mais
  faladas: tikuna, guarani kaiowá, guajajara e kaingang.
- O catálogo embutido (offline) traz **105 línguas indígenas do
  Brasil** selecionáveis (`assets/linguas-indigenas-brasil.js`), dentro
  das 597 do catálogo. **Não são as 295** — dizer isso seria mentira.
- O resto entra pelo catálogo ISO 639-3 inteiro preguiçoso (7.322,
  tabela SIL) ao marcar "Várias línguas", e pelo campo livre com nome
  e código. Nome contado pelo Censo e código ISO nem sempre têm
  correspondência 1:1; o Tradutor não finge esse mapeamento.
- O **Inventário Nacional da Diversidade Linguística (INDL/IPHAN)**,
  criado pelo Decreto nº 7.387/2010, é o instrumento oficial de
  identificação e valorização dessas línguas; inventário concluído e
  título de Referência Cultural Brasileira alcançam só parte delas.

## O que "suporte" quer dizer aqui — e o que não quer

Suporte implementado:

1. Catálogo selecionável offline, com nome em português, nome em
   inglês, apelidos/nome próprio de busca e código ISO 639-3 conferido
   contra a tabela local em teste.
2. Busca sem acento e campo livre resolvendo nome próprio/apelido
   quando ele aponta uma língua só (apelido ambíguo, como "yanomami"
   para wca/guu/shb, mostra todas e não escolhe calado).
3. Código âncora no prompt da IA da pessoa, glossário e biblioteca de
   referência que ela subir mandando na terminologia.
4. Relatório nomeando, em cada língua indígena brasileira, que a
   revisão de falante decide o sentido.

Não implementado / não provado:

- **Qualidade de tradução NÃO PROVADA** em nenhuma delas sem revisão
  de falante. IA propõe; falante/comunidade decide sentido e termo.
  Termo sem fonte não é promovido.
- **NLLB-200 local**: na lista de línguas do modelo só consta o
  guarani (`grn_Latn`) desta lista brasileira. Kayapó e as demais não
  estão no NLLB-200; não há rota local fingida para elas. A tradução
  delas é pela IA da pessoa (chave dela), com glossário/referência.
- Interface do site nas línguas indígenas: só guarani e tupi estão nas
  37 línguas próprias da interface. Interface em kayapó e nas outras
  é trabalho futuro com falante, não tradução automática da tela.
- OCR de texto em língua indígena: depende da escrita e do material;
  não medido. Fonte Unicode embutida cobre os caracteres latinos
  estendidos usuais (ex.: ê, ô, ã, ’), conferido pelo gate de fonte.

## Fontes

- IBGE, Censo Demográfico 2022: etnias e línguas indígenas —
  https://educa.ibge.gov.br/jovens/materias-especiais/23094-a-diversidade-dos-povos-indigenas-no-brasil-etnias-e-linguas.html
- IPHAN, Inventário Nacional da Diversidade Linguística —
  https://www.gov.br/iphan/pt-br/sala-de-imprensa/notas-e-avisos-de-pauta/iphan-lanca-plataforma-digital-do-inventario-nacional-da-diversidade-linguistica
- Língua caiapó/mebêngôkre, ISO 639-3 `txu` —
  https://pt.wikipedia.org/wiki/L%C3%ADngua_caiap%C3%B3
- NLLB-200, lista de línguas (guarani `grn_Latn`) —
  https://nllb.com/nllb-200-language-codes/
- Códigos conferidos em `assets/data/iso639-3-mundo.tsv` (SIL ISO
  639-3) pelo teste `tests/linguas-indigenas-brasil.test.mjs`.

Campo no Moto G15 e revisão por falante de qualquer uma delas:
**NÃO PROVADOS**.

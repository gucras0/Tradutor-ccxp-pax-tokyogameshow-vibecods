# Padrão CBZ de indústria — perfil de teste sem redistribuir

Data da medição: 2026-12-16 (America/Sao_Paulo).

O arquivo privado enviado pelo Gustavo foi usado só localmente para medir
estrutura e prontidão de OCR. Nenhuma página, texto, nome da obra ou cópia
do arquivo entrou no repositório, em pacote ou em teste. O CI executa um
clone sintético com a mesma estrutura; quem tiver o arquivo privado pode
conferir o original no próprio aparelho/computador com:

```sh
CBZ_PADRAO_PRIVADO=/caminho/do/arquivo.cbz \
  node tests/cbz-padrao-industria-334.test.mjs
```

## Estrutura medida

| Item | Medido |
|---|---:|
| Entradas | 52 imagens |
| Pastas | 0; todas na raiz |
| Extensões | 50 JPG + 2 PNG |
| Dimensões | 52 × 1350×1920 |
| Método ZIP | STORE nas 52 entradas |
| Bytes das páginas somados | 24.426.891 |
| Arquivo CBZ | 24.439.517 bytes |
| Página menor / mediana / maior | 5.229 / 456.385 / 941.635 bytes |
| Marcadores de capítulo nos nomes | c001: 22, c002: 19, c003: 11 |
| Ordem estrutural | p000, p000x1, p000x2, p001…p049 |
| PNG | p047 e p048 |
| Modos decodificados localmente | 49 RGB + 3 tons de cinza |

A ordem natural coloca os extras `p000x1` e `p000x2` entre a capa
`p000` e `p001`, e mantém c001 → c002 → c003 sem misturar capítulos.

## Prontidão de OCR medida sem extrair texto

- Todas as 52 imagens decodificaram localmente. Decodificar e calcular
  densidade/bordas das 52 na VM levou 9,9 s com PIL/NumPy; isso **não** é
  tempo de OCR nem tempo no Moto G15.
- Fração de pixels escuros (`cinza < 180`): mediana de 19,3% por página;
  fração muito escura (`cinza < 80`): mediana de 2,5%.
- Densidade de bordas por gradiente: mediana de 3,5% por página.
- Há página praticamente branca e página predominantemente escura no
  conjunto; por isso página vazia precisa cachear sem re-OCR e balão
  fraco precisa da variante invertida já existente.
- No Android/até 4 GB, o teto atual amplia 1350 → 1600 px
  (escala 1,185; altura OCR 2276 px). Um canvas RGBA nesse tamanho ocupa
  cerca de 13,9 MiB, antes das cópias temporárias do preprocesso.
- Rota normal para japonês: Tesseract `jpn+jpn_vert`; manga-ocr segue
  opcional avisado, nunca padrão.

OCR real das páginas **não foi executado nesta medição**: não havia motor
Tesseract local instalado e nenhum texto foi extraído ou redistribuído.
O teste permanente simula a sessão OCR nas 52 páginas, com trava na
página 27, worker recriado, sinal de vida numa página lenta, balões
verticais em 1350×1920 e lotes de tradução limitados. Isso é mock de
comportamento, não prova de leitura nem de campo.

## Correção que o padrão expôs

Antes, classificar o capítulo puro extraía as 52 páginas três vezes
(adição, rota de documentos e abertura) antes do OCR: o contador do
teste marcou **156 extrações**. Agora ZIP/CBZ puro de imagens decide
pelos metadados do diretório central, respeita orçamento por tamanho
declarado e segue o arquivo original; as páginas só são extraídas na
leitura para OCR. O atalho vale só para entradas STORE, em que tamanho
declarado e tamanho guardado coincidem; CBZ comprimido continua
extraindo na classificação para conferir o tamanho real. Pacote misto,
documento, arquivo aninhado e pastas
que viram capítulos separados continuam extraindo para resolver tudo.

Teste: `tests/cbz-padrao-industria-334.test.mjs` (vermelho 156 → verde 0
extrações na classificação; clone sintético e, quando informado, CBZ
privado local). Campo frio no Moto G15, qualidade do OCR japonês,
tradução correta e calor seguem **NÃO PROVADOS** até o teste no aparelho
e a palavra do Gustavo.

# Auditoria — sugestões de mangá em JavaScript e peças do Mangit

Data: 17/12/2026. Autor da sugestão auditada: texto colado por Gustavo
(IA externa, não decisão dele). Mangit lido no repositório público
`mirzemehdi/mangit-web`, commit `5ce895f`, licença Apache-2.0.

## O que a sugestão acertou e já existia aqui

- Página/CBZ/PDF no canvas, balões com `{bbox, texto, tradução}`,
  inpainting só na máscara do letreiro e lettering com quebra medida:
  já é o caminho real (`assets/manga.js`, visão da IA da pessoa como
  leitora principal, OCR local de reserva, refinamento por pixels,
  máscara/inpainting, forma oval, onomatopeia com asterisco/rodapé).
- Glossário/nomes consistentes entre páginas: já existe (glossário da
  pessoa + contexto de falas vizinhas), sem Firestore compartilhado —
  nome de obra da pessoa não sai do aparelho para glossário público.
- Segunda chance quando a leitura falha: já existe para página de
  visão; o teto por página entrou agora também como plano nomeado.

## O que foi recusado, com motivo

- **Apify/Torii/Scan Translator como motor**: serviço pago/créditos,
  página sai para terceiro, sem licença de código para reaproveitar.
  Contra AGPL/sem venda, chave da própria pessoa e restrito local.
- **Chave só em memória, sem guardar**: contra a regra do Gustavo —
  guardado e chaves nunca se apagam para testar; a pessoa escolhe.
- **Extensão MV3 como alvo**: o produto é o site no Moto G15; extensão
  de desktop não resolve o campo dele.
- **Gemini Nano/Firebase do Mangit**: Nano é Chrome desktop com flag,
  não provado no Moto G15; Firebase/App Check/Remote Config é
  infraestrutura do autor deles, não entra. Benchmark deles (15
  páginas, MacBook) é relato deles, NÃO MEDIDO aqui.
- **JaivigneshJv/Manga-Translator**: README diz MIT, sem arquivo
  LICENSE — concessão incompleta; código Python/Windows, retângulo
  branco sobre a arte. Nada copiado.
- **Miron47486/Meta-Muse-Spark-1.3-Free**: código vazio de fachada e
  ZIP opaco — isca, não baixar nem executar.

## Peças do Mangit implementadas (ideia Apache-2.0, código original)

Nenhum código, prompt ou texto do Mangit foi copiado. Ideia geral
reimplementada em `assets/manga-hibrido.js`, citada em
`THIRD-PARTY-LICENSES.md`:

1. **Detector de balão sem modelo, em sombra**
   (`detectMangaBubbleCandidates`): regiões claras cercadas (não
   tocam a margem) com tinta dentro, forma (retangular/oval/
   irregular) e direção estimada por projeção da tinta. Grade com
   teto de células para celular fraco. Roda no desenho com o mesmo
   retrato de pixels; candidato sem balão da visão/OCR vira contagem
   de revisão no relatório e em `metricas.detectorSemModelo`.
   Nunca pinta, nunca traduz, nunca declara página sem texto.
2. **Roteamento por dificuldade** (`planMangaHybridRouting`):
   vertical CJK → visão; horizontal confiante → local; vazio/incerto
   → segunda opinião com teto por página (padrão 4); teto estourado
   ou restrito/local → revisão local nomeada, nunca nuvem silenciosa.
   É plano/auditoria (`metricas.roteamentoHibrido`); quem gasta é o
   caminho real com teto e confirmação da pessoa.
3. **Contagem do que ficou local × nuvem** no plano, sem telemetria:
   nada sai do aparelho por esta peça.

## Prova e limites

- Teste `tests/manga-hibrido-mangit-370.test.mjs` vermelho→verde:
  sintético oval vertical + retangular horizontal, página branca sem
  balão inventado, cobertura sombra, teto de segunda opinião e
  restrito nunca nuvem.
- Medição na página piloto real guardada (959×1400, só números):
  9 candidatos em 43 ms no desktop desta oficina para 7 balões
  conhecidos — há candidato a mais/painel cercado, por isso sombra,
  não autoridade. Tempo/calor no Moto G15: NÃO MEDIDOS.
- Vizinhos ZIP70–74 verdes. Suíte inteira e publicação: frente
  integrada da próxima versão; campo frio NÃO PROVADO, nenhum ticket
  fechado por esta peça.

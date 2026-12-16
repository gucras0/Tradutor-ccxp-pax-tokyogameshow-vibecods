# Tradutores de mangá com IA no GitHub — comparação e o que entrou

Data: 16/12/2026. Pesquisa em páginas públicas do GitHub e comparações
que declaram ter conferido README/API do GitHub. Isto não é parecer
jurídico nem prova de campo: página de mangá real no Moto G15 segue
**NÃO PROVADO**.

## Projetos achados

| Projeto | O que faz | Licença do código | Serve copiar para cá? |
|---|---|---|---|
| zyddnys/manga-image-translator | Pipeline Python: detectar texto, OCR, traduzir, apagar/repintar (inpainting), redesenhar; lote, web UI e servidor | GPL-3.0 | Licença de código compatível em tese com AGPL-3.0 pela combinação GPL/AGPL, mas é Python/GPU/modelos grandes; não roda como está no navegador do celular. Nenhum código foi copiado nesta rodada. |
| dmMaze/BallonsTranslator | Editor desktop de mangá/comic: detectar, OCR, inpainting, traduzir, editar balão e exportar | GPL-3.0 | Mesma observação: editor Python/PyTorch de desktop. Ideia de revisão humana do balão já existia aqui. Nenhum código copiado. |
| ogkalu2/comic-translate | App desktop/extensão: detector de texto/balão, OCR por língua, tradução por IA, inpainting; imagens, PDF, EPUB, CBR/CBZ | Apache-2.0 | Apache-2.0 é compatível com AGPL-3.0 mantendo avisos, mas o app/modelos são desktop. A ideia geral de rota OCR por língua e região separada foi reimplementada em JavaScript original. |
| Aloxaf/koharu | App Rust/Tauri: detecção de balão, OCR, inpainting, LLM, texto vertical CJK, canvas de edição | Aplicativo GPL-3.0; subcrates Apache-2.0 | Não copiar o aplicativo Rust para o site. Ideia geral de separar detecção/OCR/máscara/tradução/edição foi aplicada no plano de região. |
| meangrinch/MangaTranslator | UI web Gradio/CLI, lote CBZ, OCR+tradução por LLM | Apache-2.0 | Código Python de servidor/desktop; nenhuma cópia. Lote CBZ já existia aqui. |
| kha-white/manga-ocr | OCR japonês especializado para recorte de balão | Apache-2.0 (biblioteca) | Já é opção avisada e nunca padrão neste projeto. Peso/licença do modelo são separados da licença da biblioteca e precisam continuar nomeados antes de qualquer mudança de padrão. |
| kha-white/mokuro | OCR de volume japonês e leitor HTML com texto selecionável sobre a página | GPL-3.0 | Leitor/overlay é ideia conhecida; nenhum código copiado. Detector/modelo dele tem licença própria. |

Fontes públicas consultadas nesta rodada: repositórios do GitHub
citados na tabela e comparação de 09/12/2026 em
`https://mangaki.app/blog/open-source-manga-translators/`, que declara
licenças/releases conferidos no README e na API do GitHub. Estrelas e
versões mudam e não foram usadas como prova de qualidade.

## Código × modelo: a parte que não pode misturar

Licença do código não licencia automaticamente peso de modelo,
dataset, fonte ou serviço. Detector, OCR, inpainting e LLM podem ter
licenças diferentes entre si, inclusive restrições não-comerciais ou
sem licença clara. Antes de baixar, embutir ou redistribuir qualquer
modelo novo é preciso ler o cartão/licença daquele modelo, registrar
origem, tamanho, hash e aviso, e medir no aparelho fraco. Nesta
rodada **nenhum modelo novo entrou** e nenhum peso foi baixado.

Também não entrou código Python/Rust de desktop: copiar e colar um
pipeline de GPU dentro de um site que precisa rodar num Moto G15 de
4 GB só trocaria um problema por outro. O que é compatível e útil no
navegador foi reimplementado pequeno, em código original, com teste.

## O que foi implementado aqui

Em `assets/manga.js`, com teste
`tests/manga-github-compat-20261216.test.mjs`:

1. `groupBubbles` agora guarda `orientation` (`vertical`/`horizontal`)
   e `lineBoxes` de cada balão, sem perder a ordem direita→esquerda
   do texto vertical japonês.
2. `planMangaRegions` separa região de fala de onomatopeia provável
   por geometria (texto curto, grande e sobre a arte) e devolve a
   máscara limitada à página. É pista para IA/pessoa confirmar:
   onomatopeia provável nunca é apagada por esta heurística sozinha;
   arte intacta + nota continua sendo o caminho dela.
3. `bubbleTranslationPrompt` manda à IA da pessoa o contexto que os
   editores de mangá usam: página, ordem de leitura, orientação,
   região provável, confiança do OCR e texto, pedindo a resposta na
   mesma ordem. Nenhuma imagem nova é enviada por essa função.
4. `mangaOcrRoute` nomeia a rota OCR por língua: Tesseract no caminho
   normal do celular; japonês aponta o manga-ocr especializado
   opcional já existente, nunca como padrão silencioso.

## O que continua faltando / NÃO PROVADO

- Detector neural de balão/texto e inpainting tipo LaMa/AOT no
  navegador: **não implementado**. Hoje a limpeza de fala é caixa na
  cor amostrada do balão; texto sobre arte complexa pode ficar feio.
- Qualidade em página real da Shonen Jump+, revista japonesa, mangá
  com foto/retícula e capítulo inteiro no Moto G15: **NÃO PROVADO**.
- Economia de fichinha do prompt com contexto: **NÃO MEDIDA**. O
  contexto é pequeno e por lote, mas medir é outra coisa.
- Fechar ticket de mangá: só com correção publicada, campo frio e
  palavra do Gustavo.

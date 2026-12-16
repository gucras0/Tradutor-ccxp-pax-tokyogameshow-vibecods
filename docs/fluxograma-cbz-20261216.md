# Fluxograma do arquivo CBZ — onde ele está, onde deu erro e a correção

Data: 16/12/2026. Arquivo padrão de teste: CBZ de 52 páginas, 24.439.517 bytes, imagens 1350×1920, sem camada de texto. Nada da obra é redistribuído neste documento.

## O caminho inteiro do arquivo

```mermaid
flowchart TD
    A["1. Pessoa escolhe o arquivo<br/>CBZ, CBR, ZIP, RAR, 7z ou PDF"] --> B["2. Guardado no aparelho<br/>não limpar guardado nem chaves"]
    B --> C{"3. É compactado<br/>ou tem arquivo dentro?"}
    C -- "Sim" --> D["4. Abrir por dentro<br/>ZIP/RAR/7z/TAR e aninhados<br/>assinatura dos bytes decide"]
    C -- "Não" --> E["5. Documento direto<br/>PDF, imagem ou texto"]
    D --> F{"6. O que tem dentro?"}
    F -- "Vários documentos" --> G["7. Todos entram na fila<br/>um por um, com aviso<br/>notas fora são nomeadas"]
    F -- "Imagens de capítulo" --> H["8. Capítulo de mangá<br/>52 páginas em ordem"]
    F -- "Misto" --> G
    G --> I["9. Ler cada documento<br/>texto do PDF ou OCR"]
    H --> J["10. Carregar motor OCR<br/>japonês horizontal + vertical"]
    J --> K["11. Ler os balões página a página<br/>página N de 52, com sinal de vida"]
    K --> L{"12. Página leu?"}
    L -- "Sim" --> M["13. Guardar OCR da página<br/>Retomar não relê o pronto"]
    L -- "Travou ou falhou" --> N["14. Limite de tempo solta a página<br/>arte preservada, erro no relatório<br/>capítulo segue"]
    N --> K
    M --> O["15. Traduzir com a IA da pessoa<br/>contexto da página e ordem de leitura"]
    I --> O
    O --> P{"16. Provedor aceitou<br/>o modelo?"}
    P -- "Não" --> Q["17. Erro nomeado, pronto guardado<br/>Retomar decide, sem regastar"]
    P -- "Sim" --> R["18. Conferência de qualidade<br/>balões, ordem, texto que sobrou"]
    R --> S["19. Redesenhar a página<br/>arte no lugar, tradução no balão"]
    S --> T["20. Baixar resultado<br/>PDF, EPUB, MOBI e relatórios"]
    T --> U["21. Botão: Não funcionou? Clique aqui<br/>ticket saneado, mesmo se funcionou"]
```

## Onde cada erro aconteceu

| Erro | Etapa do fluxograma | O que a pessoa viu | Causa conferida | Correção | Estado |
|---|---|---|---|---|---|
| ZIP só traduziu o 1º PDF | 6–7 | Só o PDF hello saiu, sem aviso | Código pegava só o primeiro documento do ZIP | Todos os documentos entram na fila, um por um; notas fora são nomeadas (v1.1.333) | Publicado; campo do ZIP inteiro ainda é a prova |
| Ticket #130 SambaNova | 15–17 | Mangá de 11 páginas parou nas 2 partes, erro 400 | Modelo padrão do Tradutor não estava na lista do relay | Padrão virou `gpt-oss-120b`, seletor igual ao relay, modelo salvo migra antes de gastar tentativa; relay deployado (v1.1.332) | Publicado; Retomar no campo é a prova |
| Ticket #131 OCR | 10–14 | “Lendo os balões (OCR)…” por cerca de 73s, sem página pronta | OCR do mangá sem limite de tempo, página ampliada demais no celular, sem guardar página pronta | Limite por página, celular fraco até 1600px, progresso, página pronta guardada, trava não prende o capítulo (v1.1.334) | Publicado; campo ainda não provou |
| `isArchiveName is not defined` / ticket #132 | 4–8 | “Não deu. Nada terminou.” antes do OCR | `manga.js` usava função de `arquivos.js` sem importar | Import corrigido e varredura de imports (v1.1.334) | Publicado; na v1.1.334 o arquivo já passou dessa etapa |
| Ticket #133 OCR | 10–14 | OCR por 70s na v1.1.334, sem avançar | Esperas fora do limite: motor até 90s, parâmetros sem limite, recriação do worker aguardada, progresso mudo | Motor até 45s, parâmetros até 10s, página solta na hora do limite, etapa mostra página N de 52 (v1.1.335) | Publicado; campo é a prova |

## Leitura simples do desenho

1. O arquivo não some: ele fica guardado no aparelho e o pronto não é regastado.
2. Compactado dentro de compactado abre por dentro até achar documento ou capítulo.
3. Capítulo de imagens não vira documento solto: as 52 páginas seguem em ordem.
4. OCR é a etapa mais pesada no celular. Por isso ela tem limite de tempo, progresso por página e guarda cada página pronta.
5. Se uma página travar, ela não pode prender o capítulo inteiro: a arte fica, o erro é nomeado e o resto segue.
6. Tradução só começa depois da leitura. Erro de provedor/modelo é outra etapa e não apaga o pronto.
7. No fim, baixar o resultado e tocar “Não funcionou? Clique aqui” mesmo se funcionou: o ticket é a prova do campo.

| Encerramento do motor OCR | 11–14 | Capítulo poderia prender no fim se `terminate()` nunca respondesse | `session.terminate()` aguardava sem teto | Teto de 5s (`OCR_TERMINATE_TIMEOUT_MS`); terminate mudo é largado, worker já fora do slot; mesmo teto no encerramento do OCR de PDF (v1.1.336) | Teste vermelho→verde; campo é a prova |

## O que ainda falta provar

- Campo frio no Moto G15 com a versão corrigida, CBZ inteiro japonês → português.
- Qualidade real do OCR japonês e da tradução nos balões.
- Página redesenhada igual, sem apagar arte nem onomatopeia.
- Ticket fechado só com correção + campo + palavra do Gustavo.

# STATUS — local × publicada × campo (Sala de Agentes e Tradutor)

Versão: 1
Atualizado: 2026-12-12 America/Sao_Paulo (v1 congelada 1.1.199, sw enxuto no install; fetch da versão publicada pendente)
Responsável pela decisão: Gustavo. Nenhuma IA manda parar o projeto.

Regra-mãe: **nenhuma resposta técnica cita versão sem apontar esta linha.**
"Pronto, verde e publicado" só com hash, saída de execução colada e versão
lida da URL pública. Versão local ≠ versão servida até o fetch provar.
Campo vazio = "sem campo", nunca "estável".
Canal estável decidido pelo Gustavo em 11/12/2026 15:58 -03 não preenche a coluna Campo.

## Estado (uma linha por frente)

| Frente | Local (versão + hash do arquivo de versão) | Publicada (versão lida por fetch da URL pública) | Campo (data, aparelho, resultado) |
|---|---|---|---|
| Sala de Agentes | `labs137` — `assets/chat.js` sha256 `ed2c724fd823b9b3f5f17a7b5dea833b1666af5ebe0c22602c4af9d3212534ab` | **não lida por fetch de texto** em 2026-12-11 16:33 UTC: `https://gucras0.github.io/sala-de-agentes/chat.html` respondeu, mas a string de versão não aparece no texto extraído (ela vive no JS). Relato anterior de publicação: labs133 — relato, não fetch. | não — moto g15 pendente para labs137 estável |
| Tradutor | `1.1.212` — `assets/basico.js` sha256 `a516e96ceb67b156f19acef90c38cc04d60e3f495e137e8afd0591e56c0cde54` | **não lida por fetch de texto** ainda para a 1.1.212: conferir `https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/` após publicar e ler o rodapé `v1.1.212 estável` da resposta; até lá, publicada é relato, não fetch. `main` conferida por commits em 12/12/2026 antes desta publicação estava na 1.1.210, SHA `df45d0de487cd31f0997b507795ded67ea9a22b7`; SHA da 1.1.212 conferir no GitHub após o push (não embutido: auto-referência). | não — campo 12/12/2026 07:54–07:56 na 1.1.193: extração 301p + OCR local 14 páginas, p.240 parada em reconhecendo >33s (log do Gustavo); 1.1.212 frio pendente (auto-pausa: Parar/Retomar e pausa sozinha se o ritmo cair) (rodapé antes de testar, nunca limpar dados do site, cópia do progresso, Retomar, `?nucleo=1`, `?logdiag=1`, `?tokenbase=1` uma de cada vez) |

## Como atualizar (nunca de memória)

1. **Local:** ler a constante no código (`CHAT_VERSION` em
   `sala/assets/chat.js`; `APP_VERSION` em `tradutor/assets/basico.js`) e
   rodar `sha256sum` nesse arquivo. Árvore local não é repositório git
   aqui — hash de commit só quando quem publica cola o hash real.
2. **Publicada:** fetch da URL pública e ler a versão **da resposta**.
   Se a string de versão não estiver no que o fetch devolve, escrever
   "não lida por fetch" com data/hora — nunca copiar a versão local.
   Para fechar esta lacuna: a versão precisa estar legível no HTML
   servido (rodapé estático atualizado a cada publicação, ou arquivo
   de versão servido), não só dentro do JS.
3. **Campo:** só com sessão real anotada (data, aparelho, tarefa,
   resultado). Sem sessão = "não". CI verde, mock, ensaio e consenso
   de IA não preenchem esta coluna.

## Frases proibidas sem esta linha conferida

- "está pronto, verde e publicado"
- "a versão servida é a local"
- "validado no Android" / "estável" com campo = não

## Lacuna aberta que este arquivo expõe

Hoje o fetch de texto **não consegue** ler a versão servida dos dois
sites. Enquanto isso não mudar, toda afirmação de versão publicada é
relato. Próxima mudança candidata (Gustavo decide): rodapé/arquivo de
versão estático servido, atualizado no mesmo ato de publicar, e teste
que reprova divergência entre constante local e esse arquivo.

# STATUS — local × publicada × campo (Sala de Agentes e Tradutor)

Versão: 1
Atualizado: 2026-12-11 15:58 America/Sao_Paulo (decisão estável do Gustavo; fetch da versão publicada pendente)
Responsável pela decisão: Gustavo. Nenhuma IA manda parar o projeto.

Regra-mãe: **nenhuma resposta técnica cita versão sem apontar esta linha.**
"Pronto, verde e publicado" só com hash, saída de execução colada e versão
lida da URL pública. Versão local ≠ versão servida até o fetch provar.
Campo vazio = "sem campo", nunca "estável".
Canal estável decidido pelo Gustavo em 11/12/2026 15:58 -03 não preenche a coluna Campo.

## Estado (uma linha por frente)

| Frente | Local (versão + hash do arquivo de versão) | Publicada (versão lida por fetch da URL pública) | Campo (data, aparelho, resultado) |
|---|---|---|---|
| Sala de Agentes | `labs137` — `assets/chat.js` sha256 `9b5fed1090b4a61dc8fdb62ae5d459b34634ab9e3fde6ebc3e038928101212d2` | **não lida por fetch de texto** em 2026-12-11 16:33 UTC: `https://gucras0.github.io/sala-de-agentes/chat.html` respondeu, mas a string de versão não aparece no texto extraído (ela vive no JS). Relato anterior de publicação: labs133 — relato, não fetch. | não — moto g15 pendente para labs137 estável |
| Tradutor | `1.1.192` — `assets/basico.js` sha256 `20d2b76a7964515988e4ea894a87b2a6df53ddd946f38008c70c338b7a3f873a` | **não lida por fetch de texto** em 2026-12-11 16:33 UTC: `https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/` respondeu (com "Ledger opt-in" na tela), mas a string `1.1.x` não aparece no texto extraído. Relato anterior: 1.1.192 publicada / Pages servindo 1.1.185 em conferência anterior — relatos conflitantes, nenhum é fetch da versão. | não — moto g15 pendente para 1.1.192 estável |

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

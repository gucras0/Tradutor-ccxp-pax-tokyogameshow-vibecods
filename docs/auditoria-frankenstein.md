# Auditoria Frankenstein — todo o GitHub do Gustavo (09/12/2026)

Pedido: “olhe todo o GitHub, todas as coisas… recompilar isso e fazer um
grande Frankenstein recompilado… auditar todo o código para ver se não
tem alguma piadinha com ISO sete mil”. Qwen FIM-CURTO2 reforçou:
inventário primeiro sem alterar, backup da cópia boa, caçar
piada/promessa/número/material cortado/referência estranha, uma peça
por vez, lista de prova separada.

## Inventário (antes de alterar)

GitHub `gucras0`: **4 repositórios**, nenhum outro.

| Repo | Estado | Ação nesta rodada |
|---|---|---|
| `Tradutor-ccxp-pax-tokyogameshow-vibecods` | produto principal, 1.1.74 publicado (`9ba4de7`) | peça 2: 1.1.75 |
| `sala-de-agentes` | labs47 publicado | peça 1: labs48 publicado (`d707723`) |
| `carrodogolpe.com` | linha de notícia **parada** por decisão do Gustavo | só inventário, não revivido |
| `Tradutor-de-livros-da-CCXP-2026-…` | repositório **vazio** (409, sem branch) | nada a recompilar; registrar |

Tradutor local: 492 arquivos, 81 MB (muito é pacote desktop `.b64`
1.1.0 antigo), `assets/*.js` 50 módulos/18.918 linhas, 179 testes.
Sala local: 171 arquivos, 4,5 MB.

## Backup da cópia boa (antes da peça do Tradutor)

`~/workspace/backups/frankenstein-2026-12-09/` com `SHA256SUMS`:
Tradutor 1.1.74 local (59 MB, sha256 `42f0938f…`) e Sala labs48
publicada (2,5 MB, sha256 `24f3933f…`). Sala pré-auditoria também em
`~/workspace/backups/sala-labs47-pre-auditoria-frankenstein-2026-12-09.tar.gz`.

## Achados com arquivo:linha

### Tradutor — corrigidos na 1.1.75
1. **Versão contraditória**: `README.md:13` “versão 1.1.7” e
   `README.md:36` “versão 1.1 final — não é versão final”, site em
   1.1.74. Agora uma verdade: **1.1.75 em desenvolvimento** (pt/en).
2. **Piadinha**: `assets/app.js:243` cena da visual novel opcional com
   FSB/Lenin/Stalin/Escobar/Kim — removida, cena fica ficção declarada.
3. **Nome de brincadeira na tela**: `assets/terminal.js:607` “Botão do
   folgado” → “Montar com sua IA” (ids internos mantidos).
4. **Título velho**: `agpl.html:5`/`licenca.html:5` v1.1.72 → v1.1.75.

### Tradutor — verificado, sem defeito
- **ISO 7000 não existe**: busca de código no GitHub `ISO 7000
  user:gucras0` = 0. O real: catálogo **386** e projeto **37**
  conferidos por import (`WORLD_LANGUAGES.length=386`,
  `PROJECT_LANGUAGES.length=37`); ~7.000 só por código/nome livre
  ISO 639-3 (`assets/api.js:722`), declarado assim.
- Unicode oculto no produto: nenhum (zero-width/bidi/tag/BOM); ZWNJ só
  no persa (`assets/i18n/fa.json`, `README.fa.md`), legítimo.
- Rickroll/lorem/TODO/FIXME: 0 no produto. Mock/fake: só teste e
  comentários anti-fingimento. `ordem.html` reconstruída: ausente, sem
  link morto. Links locais mortos: 1 falso positivo em `README.zh.md`
  (texto traduzido dentro de link). IDs duplicados no HTML: nenhum.
- Páginas com versão antiga datada e rotulada como histórico
  (`conformidade-agpl.html` 1.1.66, `contrato-ticket.html` 1.1.66,
  `funcionalidades.html`/`formulario-falante.html` labs48 de
  08/12/2026): registro, não promessa atual — mantidas.
- Pacotes desktop `.b64` são 1.1.0: antigos e ditos como pacote, não
  como versão do site. Recompilar pacotes é do ritual de fechamento.

### Sala — corrigidos e publicados na labs48
Licença MIT×AGPL unificada em AGPL-3.0-or-later (mod Minecraft segue
MIT, decisão registrada), versão labs47×labs41×labs39 unificada em
labs48, fala “testei no Android” da demo removida, “pronto, testado” e
“evolui sozinho” corrigidos. Relatório: `docs/auditoria-frankenstein.md`
no repo da Sala. Sem ISO 7000/rickroll/lorem/TODO/unicode oculto.

### Não alterado, por decisão
- `carrodogolpe.com`: parado, não revivido.
- Repo antigo vazio: apagar/arquivar é decisão do Gustavo.
- 35 READMEs traduzidos e pacotes antigos: tradução total e pacotes
  novos no ritual “fechamos o produto”.

## Lista de prova (separada, sem misturar)

- **Codificado**: Sala labs48; Tradutor 1.1.75 (versão, README, cena,
  botão, títulos AGPL, este relatório, teste novo).
- **Testado (Node/local)**: ci-local inteiro da Sala verde; ci-local do
  Tradutor rodado nesta rodada (resultado no diário/CHANGELOG).
  Números 386/37 por import real.
- **Aparelho (Android/moto g15)**: **não testado** nesta rodada.
  IA Labs com conta Google real, MOBI no aparelho e P2P em dois
  aparelhos seguem pendentes — não declarar validado.
- **Revisado por outra IA**: Qwen leu 1.1.63 (87 partes) e 4 módulos da
  1.1.70; a resposta FIM-CURTO/FIM-CURTO2 foi teórica, sem ler código
  novo nem medir. Achados dela foram conferidos no código antes de
  virar correção; nada reconstruído de material cortado.
- **Publicado**: Sala labs48 commit `d707723`, ao vivo 200 com labs48.
  Tradutor 1.1.74 commit `9ba4de7` (ticket #14 + Qwen FIM-CURTO);
  1.1.75 publicado nesta rodada após ci-local verde (commit no
  relatório final da rodada).

EN: Frankenstein audit across all 4 gucras0 repos. Inventory first,
SHA-256 backup before touching the Tradutor, one piece at a time
(Sala labs48 published, then Tradutor 1.1.75), news line inventoried
only. No “ISO 7000” exists (GitHub code search: 0); 386/37 verified by
import, ~7,000 only via free ISO 639-3 code. FSB joke and “lazy
button” removed, README version truth unified. Proof split:
coded / Node-tested / device-untested / Qwen-reviewed-theoretical /
published — Android and real Google account remain unproven.

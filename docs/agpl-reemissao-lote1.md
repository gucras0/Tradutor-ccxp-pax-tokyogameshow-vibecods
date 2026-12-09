# AGPL-01..14 reemitidos com linha vista (lote 1, 1.1.68)

Leitura feita nesta rodada: `assets/cdn.js` (202 linhas), `assets/p2p.js`,
`assets/exportar.js`, `assets/qualidade.js`, `assets/musica.js`, `LICENSE`
(AGPL-3.0 íntegra, 661 linhas), `THIRD-PARTY-LICENSES.md`. Os 14 itens
eram proposta do Qwen, não auditoria; abaixo cada um com linha ou estado.

| Item | Estado com linha |
|---|---|
| AGPL-01 oferta de fonte | Fixada em `8ec2b34` (1.1.63) em `index.html:95`, `agpl.html`/`licenca.html`; **defasada** vs versão servida — pino avança pro commit desta rodada na próxima publicação. Tag não inventada. |
| AGPL-02 LICENSE no repo | `LICENSE:1` GNU AGPL v3 íntegra. |
| AGPL-03 terceiros | `THIRD-PARTY-LICENSES.md`: libs Apache/MIT/OFL, JSZip dual, não-livres opt-in marcados. Corrigido OpenDyslexic (não baixa mais). |
| AGPL-04 SRI código CDN | `cdn.js:36-69` sha384 fixados, `cdn.js:85-92` fetch+confere antes de executar, byte alterado não roda. |
| AGPL-05 SRI fontes | `cdn.js:123-141` FONT_INTEGRITY + cachedFont confere até cache. |
| AGPL-06 lacunas SRI | Fora do cdn.js: `leitor.js:7,17` foliate/transformers, `local-ia.js:13` transformers/kokoro/webllm (versão fixada, sem SRI — import com chunks relativos), `cdn.js:149-157` core/tessdata OCR sem SRI (declarado). Opt-in/lazy, não exigido. |
| AGPL-07 P2P transporte | `p2p.js:1-5,35-37` WebRTC manual copiar/colar, `iceServers: []`, sem STUN/TURN/servidor. |
| AGPL-08 P2P egress | **Defeito corrigido 1.1.68:** envio sem gate → `p2p.js:65-67,86` `p2pShareAllowed`/`canShare`, `basico.js:1773` Modo Missão barra. |
| AGPL-09 egress geral | `qualidade.js:300-348` (egressAllowed/assertEgressUrl, loopback só local), aplicado `api.js:2159,2180,2209,2230,2469,2547,2722,2743,2762`. |
| AGPL-10 MOBI | `exportar.js:250-473` PalmDB/MOBI/EXTH JS puro, PalmDOC, trailing multibyte; abrir no Kindle do Gustavo segue pendente (aparelho). |
| AGPL-11 música | `musica.js:63` nocookie, `:92` iframe_api youtube.com, `:103` desligada guardada não carrega script; ligada carrega na abertura (decisão do autor). |
| AGPL-12 acessibilidade/CSP | **Defeito corrigido 1.1.68:** `acessibilidade.js` baixava fonts.cdnfonts.com barrado pela CSP `index.html:5`; agora só fonte instalada/sistema. |
| AGPL-13 teleName | Corrigido 1.1.64, teste `tests/qwen-agpl13-telename.test.mjs` exit 0. |
| AGPL-14 não vender | Decisão de negócio registrada; AGPL permite vender, sem cláusula anti-venda (§7). |

Limites: não prova Android/CORS/chave real/MOBI no aparelho; SRI das
lacunas do item 06 segue desenho (hash de entry não cobre chunks).

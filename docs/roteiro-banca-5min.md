# Roteiro de banca — 5 minutos (honesto)

Regra da apresentação: **nada fingido**. Parte guardada/cache se apresenta
como guardada, nunca como chamada ao vivo. Métrica é a medida na rodada.
Fé pública não se promete. QR forense sai em imagem (SVG) no juramentado
 e `validar.html` confere hash localmente. P2P é mesma rede, código
copiar/colar. Pacote completo: `docs/pacote-banca-vizine.md`. Versão banca+ONU
(modo avião, não-egress, Modo Missão): `docs/roteiro-5min-banca-onu.md`.

## 0:00–1:00 — O problema

"Traduzir livro/documento com termo exato: glossário manda, livro oficial
vence, termo sem equivalente ganha nota [N. do T.], erro do original fica
[sic]. Roda no navegador, chave da pessoa, sem servidor nosso guardando
o livro." Mostrar a tela única (arquivo, carga, chave, língua, Traduzir).

## 1:00–2:00 — Documento real, termo crítico

Subir documento ucraniano trabalhista (ou o de reserva, dito como reserva).
Mostrar: glossário de referência com proveniência entra só no termo
presente e abaixo do glossário da carga; transliteração oficial de nome.
Se usar arquivo de reserva/cache, dizer: "este já estava guardado neste
aparelho — não é chamada ao vivo".

## 2:00–3:00 — Juramentado + espelho ONU

Ligar "Tradução juramentada (termo exato)" e "Espelho ONU". Explicar a
cláusula: fidelidade integral + auditoria + hash; fé pública é ato do
TPIC, o site não promete. Mostrar o PDF espelhado: original à esquerda,
tradução à direita, parágrafo alinhado, Página X de Y.

## 3:00–4:00 — Failsafe ao vivo

Parar no meio (botão Parar ou fechar a aba), reabrir: "Retomar a tradução"
continua sem regastar o pronto. Dizer o limite: guardado é neste aparelho;
limpar dados do site apaga. Se a rede/chave falhar na hora, mostrar a
falha listada e a retomada — não trocar por resultado velho calado.

## 4:00–5:00 — Auditoria e métricas

Abrir `auditoria.json` e o `laudo-pericial.md`: hashes SHA-256
(juramentado), `qr-forense.svg`, métricas medidas nesta rodada (partes chamadas agora,
aprovadas de primeira, reparos, tempo) e a memória TMX que sai junto.
Fechar com os limites: alinhamento do espelho é por parágrafo; glossário
de referência não é fonte oficial; campo Android é o teste que vale.

## Emboscadas prováveis (resposta curta e verdadeira)

- **"Isso tem fé pública?"** Não. Prepara texto fiel + auditoria; fé
  pública é do tradutor juramentado (TPIC).
- **"Foi ao vivo ou cache?"** O painel diz quantas partes foram chamadas
  agora; guardado/cache não conta como ao vivo.
- **"E se a IA inventar termo?"** Glossário/carga mandam, QA reprova
  termo proibido/número que some/[sic] que some, correção só na parte
  com problema.
- **"E documento escaneado?"** OCR local opt-in, neste aparelho, texto
  marcado p/ conferir — OCR erra e isso é dito.
- **"Funciona sem internet?"** Interface, guardado, retomada,
  exportação do pronto e validação de hash sim (offline); tradução
  nova precisa da IA da chave ou motor local já baixado (opt-in).
  P2P é mesma rede com código copiar/colar, sem servidor nosso.
- **"Cadê o QR?"** `qr-forense.svg` sai no modo juramentado (encoder
  próprio); escanear abre a validação com os hashes. Conferir com a
  câmera antes, no checklist do pacote da banca.
- **"Consenso é aprendizado de máquina?"** É seleção por medoide
  (similaridade média de trigramas) entre saídas — família do
  consensus decoding, não agrupamento por consenso nem
  semissupervisionado. Erro correlacionado pode vencer junto; por
  isso é opt-in e o QA determinístico continua depois.

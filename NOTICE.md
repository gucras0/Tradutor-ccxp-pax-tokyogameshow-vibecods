# NOTICE — Tradutor de Livros RPG

Copyright (C) 2026 guca0 e contribuidores do projeto
Rubik's Cube Human Rights. Autor identificado pelo pseudônimo e
pela banda, sem nome completo neste repositório.

O Tradutor é software livre sob **GNU AGPL-3.0** (veja
[LICENSE](LICENSE)). A AGPL garante o código a quem recebe ou usa
pela rede; não garante manutenção, hospedagem, marca, API de
terceiro nem pesos de modelo com licença própria. A lista completa
com fontes está em [THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md);
este NOTICE é o resumo verificável por script.

## Dependências livres (CDN lazy)

PDF.js 4.2.67 (Apache-2.0), pdf-lib 1.17.1 (MIT),
@pdf-lib/fontkit 1.1.1 (MIT), JSZip 3.10.1 (MIT ou GPL-3.0 dual),
Tesseract.js 5.1.1 + core 5.1.0 (Apache-2.0), tessdata 4.0.0
(Apache-2.0), foliate-js 1.0.1 (MIT), Transformers.js 3.5.2
(Apache-2.0), kokoro-js 1.2.1 (Apache-2.0), WebLLM 0.2.89
(Apache-2.0), Whisper (MIT), fontes Noto (SIL OFL-1.1).

Integridade: o motor WebLLM é conferido por SHA-256 fixado no
código antes de importar; as demais bibliotecas de CDN e os
pesos/WASM/tokenizer dos modelos seguem sem hash fixado pelo
Tradutor — limite honesto, não promessa.

## Não livre — opcional, opt-in, nunca exigido

Modelo NLLB-200 (Meta, CC-BY-NC 4.0) e Llama 3.2 (Meta, Llama
Community License): só com pedido explícito e aviso na tela.
Provedores de IA: termos de cada empresa, chave da própria
pessoa. YouTube/Google Tradutor: termos do Google, desligáveis.

Verificação: `tests/partes5-8-11191.test.mjs` reprova se este
arquivo sumir ou perder licença/modelo não-livre/limite honesto.

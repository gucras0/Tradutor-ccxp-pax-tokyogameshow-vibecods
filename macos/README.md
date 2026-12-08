# Tradutor de Livros RPG no macOS


> Snapshot publicado: `labs41`. O site atual é o `labs42`; remontar do código-fonte atual gera pacote `labs42`. Instalar em máquina real é teste da comunidade.
Versão macOS publicada no GitHub: `tradutor-livros-rpg_1.0.0+labs41_macos.zip` (em base64 em partes neste repo, porque o
envio por aqui só aceita texto e tem limite de tamanho). Baixe a pasta `macos/` (ou clone o repo) e:

```sh
cat tradutor-livros-rpg_1.0.0+labs41_macos.zip.b64.part* | base64 -d > tradutor-livros-rpg_1.0.0+labs41_macos.zip
sha256sum -c SHA256SUMS   # no macOS: shasum -a 256 -c SHA256SUMS
```

Extraia o .zip, arraste `Tradutor de Livros RPG.app` pra Aplicativos e, na 1ª vez, clique com o botão direito > Abrir (app sem assinatura da Apple). Usa o `python3` do sistema.

Abrir sobe um servidor só neste aparelho (`127.0.0.1:8765`) e abre o site no
navegador: funciona offline, sem depender do GitHub Pages. A chave de IA
continua só na aba. Pra remontar os pacotes do código-fonte:
`python3 desktop/build-desktop.py` (Windows + macOS, gera `labs42`) e
`python3 linux/build-deb.py` (Linux .deb).

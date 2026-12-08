# Tradutor de Livros RPG no macOS


> Versão publicada: `labs44` — a mesma versão do site. Instalar em máquina real é teste da comunidade.
Versão macOS publicada no GitHub: `tradutor-livros-rpg_1.1.0+labs44_macos.zip` (em base64 em partes neste repo, porque o
envio por aqui só aceita texto e tem limite de tamanho). Baixe a pasta `macos/` (ou clone o repo) e:

```sh
cat tradutor-livros-rpg_1.1.0+labs44_macos.zip.b64.part* | base64 -d > tradutor-livros-rpg_1.1.0+labs44_macos.zip
sha256sum -c SHA256SUMS   # no macOS: shasum -a 256 -c SHA256SUMS
```

Extraia o .zip, arraste `Tradutor de Livros RPG.app` pra Aplicativos e, na 1ª vez, clique com o botão direito > Abrir (app sem assinatura da Apple). Usa o `python3` do sistema.

Abrir sobe um servidor só neste aparelho (`127.0.0.1:8765`) e abre o site no
navegador: funciona offline, sem depender do GitHub Pages. A chave de IA
continua só na aba. Pra remontar os pacotes do código-fonte:
`python3 desktop/build-desktop.py` (Windows + macOS, gera `labs44`) e
`python3 linux/build-deb.py` (Linux .deb).

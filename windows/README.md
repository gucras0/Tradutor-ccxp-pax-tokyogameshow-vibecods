# Tradutor de Livros RPG no Windows


> Snapshot publicado: `labs41`. O site atual é o `labs42`; remontar do código-fonte atual gera pacote `labs42`. Instalar em máquina real é teste da comunidade.
Versão Windows publicada no GitHub: `tradutor-livros-rpg_1.0.0+labs41_windows.zip` (em base64 em partes neste repo, porque o
envio por aqui só aceita texto e tem limite de tamanho). Baixe a pasta `windows/` (ou clone o repo) e:

```sh
cat tradutor-livros-rpg_1.0.0+labs41_windows.zip.b64.part* | base64 -d > tradutor-livros-rpg_1.0.0+labs41_windows.zip
sha256sum -c SHA256SUMS   # no macOS: shasum -a 256 -c SHA256SUMS
```

Extraia o .zip e clique duas vezes em `Iniciar-tradutor-livros-rpg.bat`. Precisa do Python (python.org); sem ele abre direto do arquivo, parcial. Sem instalador assinado: o Windows pode pedir confirmação na 1ª vez.

Abrir sobe um servidor só neste aparelho (`127.0.0.1:8765`) e abre o site no
navegador: funciona offline, sem depender do GitHub Pages. A chave de IA
continua só na aba. Pra remontar os pacotes do código-fonte:
`python3 desktop/build-desktop.py` (Windows + macOS, gera `labs42`) e
`python3 linux/build-deb.py` (Linux .deb).

# Tradutor de Livros RPG no Linux (.deb)


> Snapshot publicado: `labs41`. O site atual é o `labs42`; remontar do código-fonte atual gera pacote `labs42`. Instalar em máquina real é teste da comunidade.
Agora tem suporte a Linux: pacote `.deb` pra Debian, Ubuntu, Mint e derivados,
instalável pelo Synaptic ou pelo `apt`. O site inteiro vai instalado no aparelho
(`/usr/share/tradutor-livros-rpg`), com ícone no menu de aplicativos. Clicar no ícone
(ou rodar `tradutor-livros-rpg` no terminal) sobe um servidor só neste aparelho
(`127.0.0.1:8765`) e abre no navegador — funciona offline, sem depender
do GitHub Pages. Se já estiver no ar, só reabre. A chave de IA continua só na aba.

Dependências: só `python3` e `xdg-utils`, que já vêm no Debian/Ubuntu.
Arquitetura `all`: serve pra qualquer máquina.

## Instalar

O binário vai em base64 neste repositório (o envio por aqui só aceita texto).
Baixe a pasta `linux/` (ou clone o repo) e decodifique:

```sh
cat tradutor-livros-rpg_1.0.0+labs41_all.deb.b64.part* | base64 -d > tradutor-livros-rpg_1.0.0+labs41_all.deb
sha256sum -c SHA256SUMS
```

Depois, um dos dois jeitos:

- **Synaptic:** menu **Arquivo → Adicionar pacotes baixados**, escolher o `.deb`.
- **Terminal:** `sudo apt install ./tradutor-livros-rpg_1.0.0+labs41_all.deb`

Pra desinstalar: `sudo apt remove tradutor-livros-rpg` (ou pelo Synaptic).

Honestidade: é um `.deb` solto — ainda não está num repositório APT nem no
Debian, então ele não aparece na busca do Synaptic pra todo mundo; quem baixa
daqui instala em qualquer Debian/Ubuntu/Mint.

## Montar o .deb do código-fonte

Na raiz do repositório clonado:

```sh
python3 linux/build-deb.py
```

Isso gera `tradutor-livros-rpg_1.0.0+labs42_all.deb` na pasta `linux/`, a partir dos
arquivos atuais do repo (sem testes, sem `.github`, sem worker) — ou seja, o
site `labs42`, um passo à frente do snapshot `labs41` publicado acima. Precisa de
`dpkg-deb` (pacote `dpkg-dev` ou o próprio `dpkg`).

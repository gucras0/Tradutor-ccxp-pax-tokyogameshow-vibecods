# Tradutor de Livros RPG no openSUSE (.rpm)


> Snapshot publicado: `labs41`. O site atual é o `labs42`; remontar do código-fonte atual gera pacote `labs42`. Instalar em máquina real é teste da comunidade.
Versão openSUSE publicada no GitHub: `tradutor-livros-rpg-1.0.0-labs41.noarch.rpm` (em base64 em partes neste
repo, porque o envio por aqui só aceita texto). Baixe a pasta `opensuse/`
(ou clone o repo) e:

```sh
cat tradutor-livros-rpg-1.0.0-labs41.noarch.rpm.b64.part* | base64 -d > tradutor-livros-rpg-1.0.0-labs41.noarch.rpm
sha256sum -c SHA256SUMS
sudo zypper install ./tradutor-livros-rpg-1.0.0-labs41.noarch.rpm
```

Também serve pra Fedora/RHEL e derivados (mesmo formato .rpm, `noarch`).
Instala o site inteiro no aparelho, com ícone no menu; abrir sobe um servidor
só local (`127.0.0.1:8765`) e abre no navegador: offline, sem depender do
GitHub Pages. A chave de IA continua só na aba. Dependências: `python3` e
`xdg-utils`. Desinstalar: `sudo zypper remove tradutor-livros-rpg`.

Honestidade: `.rpm` solto, ainda sem repositório no openSUSE Build Service —
não aparece na busca do YaST pra todo mundo; quem baixa daqui instala.
O pacote foi montado em Python puro (`opensuse/build-rpm.py`, sem rpmbuild) e
conferido com leitor de RPM; confirmação instalando num openSUSE de verdade
fica pra comunidade. Tem também o `tradutor-livros-rpg.spec` pra montar com `rpmbuild`.

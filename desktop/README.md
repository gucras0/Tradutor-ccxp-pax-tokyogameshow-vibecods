# Versões desktop: Linux, openSUSE/Fedora, Windows e macOS

**Versão 1.1 em desenvolvimento** (site build interno `labs65`; pacotes `1.1.0+labs44`, remontados no fechamento) — não é versão final. Branch `main` é a 1.1 em desenvolvimento; branch `experimental` pode quebrar. Diário: [../docs/diario-de-desenvolvimento.md](../docs/diario-de-desenvolvimento.md).

**Version 1.1 in development** (site internal build `labs65`; packages `1.1.0+labs44`, rebuilt at closing) — not a final version. The `main` branch is 1.1 in development; the `experimental` branch may break. Diary: [../docs/diario-de-desenvolvimento.md](../docs/diario-de-desenvolvimento.md).

- **Linux (.deb, Synaptic/apt):** [`../linux/`](../linux/README.md)
- **openSUSE/Fedora (.rpm):** [`../opensuse/`](../opensuse/README.md)
- **Windows (.zip + .bat):** [`../windows/`](../windows/README.md)
- **macOS (.app em .zip):** [`../macos/`](../macos/README.md)

Os quatro instalam o site inteiro no aparelho e abrem no navegador via servidor
só local (`127.0.0.1:8765`): offline, sem depender do GitHub Pages, chave de
IA só na aba. Pacotes vão em base64 em partes no repo (envio só aceita texto, com limite), cada um
com `SHA256SUMS`. Honestidade: os pacotes publicados aqui são a mesma versão do site,
`labs44` — tudo uniforme, sem snapshot atrasado. Remontar do código-fonte
atual gera o mesmo pacote `labs44`: `python3 desktop/build-desktop.py` (Windows/macOS),
`python3 linux/build-deb.py` (Linux .deb) e `python3 opensuse/build-rpm.py`
(openSUSE/Fedora .rpm). Instalar em máquina real é teste da comunidade —
quebrou, abra ticket com aparelho + passo onde parou. TempleOS ficou de
fora porque não tem rede; Android/iOS seguem no navegador, sem instalar.

## Checklist da comunidade (o que só máquina real prova)

Daqui foram conferidos: decodificar cada pacote publicado (base64 em
partes), `sha256` batendo com `SHA256SUMS`, extrair `.deb`/`.rpm`/`.zip`,
servir o site do pacote em `127.0.0.1` igual ao lançador e abrir os
módulos com HTTP 200 confirmando `labs44` dentro do pacote. O que falta
é só o que exige aparelho/conta de verdade — passo exato:

1. **Linux (.deb):** baixar a pasta `linux/`, `cat *.b64.part* | base64 -d > tradutor-livros-rpg_1.1.0+labs44_all.deb`, `sha256sum -c SHA256SUMS`, instalar pelo Synaptic (Arquivo → Adicionar pacotes baixados) ou `sudo apt install ./tradutor-livros-rpg_1.1.0+labs44_all.deb`, clicar no ícone e confirmar que abre em `127.0.0.1:8765`. Sem repositório APT: não aparece na busca do Synaptic pra todo mundo.
2. **openSUSE/Fedora (.rpm):** baixar a pasta `opensuse/`, decodificar igual, `sha256sum -c SHA256SUMS`, `sudo zypper install ./tradutor-livros-rpg-1.1.0-labs44.noarch.rpm` (Fedora: `sudo dnf install ./...rpm`), clicar no ícone. Sem repositório OBS.
3. **Windows (.zip):** decodificar, conferir o `sha256`, extrair e clicar em `Iniciar-tradutor-livros-rpg.bat` (precisa do Python). Sem assinatura: o Windows pode pedir confirmação na 1ª vez.
4. **macOS (.app):** decodificar, conferir o `sha256`, extrair, arrastar o `.app` pra Aplicativos e na 1ª vez botão direito → Abrir. Sem assinatura da Apple: o Gatekeeper pede confirmação uma vez.
5. **Livro real + chave real:** subir um livro de verdade, colar uma chave de verdade e traduzir até baixar o PDF; contar no ticket o aparelho, o passo onde parou e a mensagem exata.

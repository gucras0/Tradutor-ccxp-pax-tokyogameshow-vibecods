# Versões desktop: Linux, openSUSE/Fedora, Windows e macOS

- **Linux (.deb, Synaptic/apt):** [`../linux/`](../linux/README.md)
- **openSUSE/Fedora (.rpm):** [`../opensuse/`](../opensuse/README.md)
- **Windows (.zip + .bat):** [`../windows/`](../windows/README.md)
- **macOS (.app em .zip):** [`../macos/`](../macos/README.md)

Os quatro instalam o site inteiro no aparelho e abrem no navegador via servidor
só local (`127.0.0.1:8765`): offline, sem depender do GitHub Pages, chave de
IA só na aba. Pacotes vão em base64 em partes no repo (envio só aceita texto, com limite), cada um
com `SHA256SUMS`. Honestidade: os pacotes publicados aqui são o snapshot
`labs41`; o site atual é o `labs42`. Remontar do código-fonte atual gera
pacote `labs42`: `python3 desktop/build-desktop.py` (Windows/macOS),
`python3 linux/build-deb.py` (Linux .deb) e `python3 opensuse/build-rpm.py`
(openSUSE/Fedora .rpm). Instalar em máquina real é teste da comunidade —
quebrou, abra ticket com aparelho + passo onde parou. TempleOS ficou de
fora porque não tem rede; Android/iOS seguem no navegador, sem instalar.

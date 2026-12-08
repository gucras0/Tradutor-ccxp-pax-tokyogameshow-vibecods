# Versões desktop: Windows, macOS e Linux

- **Linux (.deb, Synaptic/apt):** [`../linux/`](../linux/README.md)
- **openSUSE/Fedora (.rpm):** [`../opensuse/`](../opensuse/README.md)
- **Windows (.zip + .bat):** [`../windows/`](../windows/README.md)
- **macOS (.app em .zip):** [`../macos/`](../macos/README.md)

Os quatro instalam o site inteiro no aparelho e abrem no navegador via servidor
só local (`127.0.0.1:8765`): offline, sem depender do GitHub Pages, chave de
IA só na aba. Pacotes vão em base64 em partes no repo (envio só aceita texto, com limite), cada um
com `SHA256SUMS`. Remontar do código-fonte: `python3 desktop/build-desktop.py`
(Windows/macOS) e `python3 linux/build-deb.py` (Linux).

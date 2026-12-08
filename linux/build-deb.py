#!/usr/bin/env python3
"""Monta o .deb do Tradutor de Livros RPG pra instalar via Synaptic/apt.
Uso, na raiz do repo clonado: python3 linux/build-deb.py"""
import shutil, subprocess, pathlib, base64, hashlib
ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT.parent
PKG, NAME, VERSION, PORT = "tradutor-livros-rpg", "Tradutor de Livros RPG", "1.0.0+labs43", 8765
DESC = "Traduz livros de RPG, manga, quadrinhos e legendas com a IA da pessoa"
ICON = 'assets/icon-512.png'
CATS = "Education;"
SKIP = {"tests", ".github", "ci-local.mjs", "worker", "linux", "windows", "macos", "desktop", "opensuse"}
stage = ROOT/"stage"/PKG
if stage.exists(): shutil.rmtree(stage)
share = stage/"usr/share"/PKG; share.mkdir(parents=True)
for item in sorted(SRC.iterdir()):
    if item.name in SKIP or item.name.startswith("."): continue
    dst = share/item.name
    if item.is_dir(): shutil.copytree(item, dst, symlinks=False)
    else: shutil.copy2(item, dst)
bindir = stage/"usr/bin"; bindir.mkdir(parents=True)
launcher = bindir/PKG
launcher.write_text(f"""#!/bin/sh
# {NAME}: servidor local so neste aparelho (127.0.0.1:{PORT}) + navegador.
URL="http://127.0.0.1:{PORT}/"
if ! python3 -c "import urllib.request,sys; urllib.request.urlopen('$URL',timeout=1)" 2>/dev/null; then
  nohup python3 -m http.server {PORT} --bind 127.0.0.1 --directory /usr/share/{PKG} >/dev/null 2>&1 &
  sleep 1
fi
exec xdg-open "$URL"
""")
launcher.chmod(0o755)
apps = stage/"usr/share/applications"; apps.mkdir(parents=True)
icon_name = "applications-education"
if ICON:
    icondir = stage/"usr/share/icons/hicolor/512x512/apps"; icondir.mkdir(parents=True)
    shutil.copy2(SRC/ICON, icondir/f"{PKG}.png"); icon_name = PKG
(apps/f"{PKG}.desktop").write_text(
    f"[Desktop Entry]\nType=Application\nName={NAME}\nComment={DESC}\n"
    f"Exec={PKG}\nIcon={icon_name}\nTerminal=false\nCategories={CATS}\n")
doc = stage/"usr/share/doc"/PKG; doc.mkdir(parents=True)
lic = SRC/"LICENSE"
(doc/"copyright").write_text(lic.read_text() if lic.exists() else "MIT\n")
shutil.copy2(SRC/"CHANGELOG.md", doc/"changelog.md")
deb = stage/"DEBIAN"; deb.mkdir()
size = sum(p.stat().st_size for p in stage.rglob("*") if p.is_file())//1024
(deb/"control").write_text(
    f"Package: {PKG}\nVersion: {VERSION}\nSection: education\nPriority: optional\n"
    f"Architecture: all\nDepends: python3, xdg-utils\nInstalled-Size: {size}\n"
    f"Maintainer: guca0 / Rubik's Cube Human Rights <https://humanrights.bio.link/>\n"
    f"Description: {DESC}\n Site completo instalado no aparelho: servidor local em\n"
    f" 127.0.0.1 e abre no navegador. Chave de IA so na aba.\n")
for d in stage.rglob("*"):
    d.chmod(0o755 if d.is_dir() or d == launcher else 0o644)
stage.chmod(0o755)
out = ROOT/f"{PKG}_{VERSION}_all.deb"
subprocess.run(["dpkg-deb", "--root-owner-group", "--build", str(stage), str(out)], check=True)
data = out.read_bytes(); sha = hashlib.sha256(data).hexdigest()
for old in ROOT.glob("*.b64*"): old.unlink()  # snapshot velho sai
encoded = base64.encodebytes(data)
if len(encoded) > 900_000:
    for i in range(0, len(encoded), 900_000):
        (ROOT/f"{out.name}.b64.part{i//900_000+1:02d}").write_bytes(encoded[i:i+900_000])
else:
    (ROOT/(out.name+".b64")).write_bytes(encoded)
(ROOT/"SHA256SUMS").write_text(f"{sha}  {out.name}\n")
shutil.rmtree(stage.parent, ignore_errors=True)
print(out, len(data), sha[:12])

import pathlib, shutil, zipfile, base64, hashlib, os, stat
HOME=pathlib.Path.home()
APPS=[dict(repo=pathlib.Path(__file__).resolve().parent.parent, pkg="tradutor-livros-rpg", name="Tradutor de Livros RPG", ver="1.1.0+labs44", port=8765)]
SKIP={"tests",".github","ci-local.mjs","worker","linux","windows","macos","desktop","opensuse"}
def site_files(src):
    for item in sorted(src.iterdir()):
        if item.name in SKIP or item.name.startswith("."): continue
        if item.is_dir():
            for p in sorted(item.rglob("*")):
                if p.is_file() and "__pycache__" not in p.parts: yield p, p.relative_to(src)
        else: yield item, pathlib.Path(item.name)
def write_pkg(repo, folder, filename, data):
    d=repo/folder; d.mkdir(exist_ok=True)
    for old in d.glob("*.b64*"): old.unlink()  # snapshot velho sai
    encoded=base64.encodebytes(data)
    if len(encoded)>900_000:
        for i in range(0,len(encoded),900_000):
            (d/f"{filename}.b64.part{i//900_000+1:02d}").write_bytes(encoded[i:i+900_000])
    else:
        (d/(filename+".b64")).write_bytes(encoded)
    sha=hashlib.sha256(data).hexdigest()
    (d/"SHA256SUMS").write_text(f"{sha}  {filename}\n")
    print(folder, filename, len(data), sha[:12])
    return sha
for a in APPS:
    repo,pkg,name,ver,port=a["repo"],a["pkg"],a["name"],a["ver"],a["port"]
    files=list(site_files(repo))
    # Windows zip
    bat=f"""@echo off
rem {name}: servidor local so neste aparelho (127.0.0.1:{port}) + navegador.
cd /d "%~dp0"
where python >nul 2>nul
if %errorlevel%==0 (
  start "{name}" /min python -m http.server {port} --bind 127.0.0.1 --directory site
  timeout /t 1 /nobreak >nul
  start http://127.0.0.1:{port}/
  exit /b
)
where py >nul 2>nul
if %errorlevel%==0 (
  start "{name}" /min py -m http.server {port} --bind 127.0.0.1 --directory site
  timeout /t 1 /nobreak >nul
  start http://127.0.0.1:{port}/
  exit /b
)
echo Python nao encontrado: abrindo direto do arquivo (offline parcial).
echo Instale o Python em python.org pra versao completa local.
start "" "site\\index.html"
"""
    readme_win=f"""{name} no Windows

1. Extraia o .zip numa pasta.
2. Clique duas vezes em Iniciar-{pkg}.bat.
Ele sobe um servidor so neste aparelho (127.0.0.1:{port}) e abre no navegador:
funciona offline, sem depender do GitHub Pages. A chave de IA fica so na aba.
Precisa do Python (python.org); sem ele, abre direto do arquivo, parcial.
Pra fechar o servidor, feche a janela minimizada "{name}".
Sem instalador assinado ainda: o Windows pode pedir confirmacao na 1a vez.
"""
    import io
    buf=io.BytesIO()
    with zipfile.ZipFile(buf,"w",zipfile.ZIP_DEFLATED) as z:
        for p,rel in files: z.write(p, f"{pkg}-windows/site/{rel.as_posix()}")
        z.writestr(f"{pkg}-windows/Iniciar-{pkg}.bat", bat.replace("\n","\r\n"))
        z.writestr(f"{pkg}-windows/LEIA-ME.txt", readme_win)
    write_pkg(repo,"windows",f"{pkg}_{ver}_windows.zip",buf.getvalue())
    # macOS .app zip
    launcher=f"""#!/bin/sh
# {name}: servidor local so neste aparelho (127.0.0.1:{port}) + navegador.
DIR="$(cd "$(dirname "$0")/../Resources/site" && pwd)"
URL="http://127.0.0.1:{port}/"
if ! python3 -c "import urllib.request; urllib.request.urlopen('$URL',timeout=1)" 2>/dev/null; then
  nohup python3 -m http.server {port} --bind 127.0.0.1 --directory "$DIR" >/dev/null 2>&1 &
  sleep 1
fi
open "$URL"
"""
    plist=f"""<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>{name}</string>
<key>CFBundleDisplayName</key><string>{name}</string>
<key>CFBundleIdentifier</key><string>io.github.gucras0.{pkg}</string>
<key>CFBundleVersion</key><string>{ver}</string>
<key>CFBundleShortVersionString</key><string>1.1.0</string>
<key>CFBundleExecutable</key><string>{pkg}</string>
<key>CFBundlePackageType</key><string>APPL</string>
</dict></plist>
"""
    buf=io.BytesIO()
    with zipfile.ZipFile(buf,"w",zipfile.ZIP_DEFLATED) as z:
        for p,rel in files: z.write(p, f"{name}.app/Contents/Resources/site/{rel.as_posix()}")
        z.writestr(f"{name}.app/Contents/Info.plist", plist)
        info=zipfile.ZipInfo(f"{name}.app/Contents/MacOS/{pkg}")
        info.external_attr=0o755<<16; info.create_system=3
        z.writestr(info, launcher)
        z.writestr("LEIA-ME.txt", f"""{name} no macOS

1. Extraia o .zip e arraste "{name}.app" pra Aplicativos (ou deixe onde esta).
2. Na 1a vez: clique com o botao direito no app > Abrir (app sem assinatura
   da Apple; o Gatekeeper pede confirmacao uma vez).
Ele sobe um servidor so neste aparelho (127.0.0.1:{port}) e abre no navegador:
offline, sem depender do GitHub Pages. A chave de IA fica so na aba.
Usa o python3 do sistema; se o macOS pedir as ferramentas de linha de
comando, aceite instalar uma vez.
""")
    write_pkg(repo,"macos",f"{pkg}_{ver}_macos.zip",buf.getvalue())

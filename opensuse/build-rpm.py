# Construtor .rpm em Python puro (sem rpmbuild): lead + assinatura + header + cpio.gz
import struct, hashlib, gzip, io, time, pathlib, shutil, base64
HOME=pathlib.Path.home()
APPS=[dict(repo=pathlib.Path(__file__).resolve().parent.parent, pkg="tradutor-livros-rpg", name="Tradutor de Livros RPG", ver="1.1.0", rel="labs44", port=8765, desc="Tradutor de Livros RPG offline", icon='assets/icon-512.png', cats="Education;")]
SKIP={"tests",".github","ci-local.mjs","worker","linux","windows","macos","desktop","opensuse"}
def collect(a):
    repo,pkg=a["repo"],a["pkg"]; files={}  # path -> (data, mode)
    for item in sorted(repo.iterdir()):
        if item.name in SKIP or item.name.startswith("."): continue
        if item.is_dir():
            for p in sorted(item.rglob("*")):
                if p.is_file() and "__pycache__" not in p.parts:
                    files[f"/usr/share/{pkg}/{p.relative_to(repo).as_posix()}"]=(p.read_bytes(),0o100644)
        else:
            files[f"/usr/share/{pkg}/{item.name}"]=(item.read_bytes(),0o100644)
    launcher=f"""#!/bin/sh
URL="http://127.0.0.1:{a['port']}/"
if ! python3 -c "import urllib.request; urllib.request.urlopen('$URL',timeout=1)" 2>/dev/null; then
  nohup python3 -m http.server {a['port']} --bind 127.0.0.1 --directory /usr/share/{pkg} >/dev/null 2>&1 &
  sleep 1
fi
exec xdg-open "$URL"
"""
    files[f"/usr/bin/{pkg}"]=(launcher.encode(),0o100755)
    icon=pkg if a["icon"] else "applications-education"
    if a["icon"]: files[f"/usr/share/icons/hicolor/512x512/apps/{pkg}.png"]=((repo/a["icon"]).read_bytes(),0o100644)
    files[f"/usr/share/applications/{pkg}.desktop"]=(f"[Desktop Entry]\nType=Application\nName={a['name']}\nComment={a['desc']}\nExec={pkg}\nIcon={icon}\nTerminal=false\nCategories={a['cats']}\n".encode(),0o100644)
    lic=repo/"LICENSE"; files[f"/usr/share/doc/{pkg}/copyright"]=((lic.read_bytes() if lic.exists() else b"MIT\n"),0o100644)
    files[f"/usr/share/doc/{pkg}/changelog.md"]=((repo/"CHANGELOG.md").read_bytes(),0o100644)
    return files
def cpio(files):
    out=io.BytesIO(); ino=1
    dirs=sorted({str(pathlib.PurePosixPath(p).parent) for p in files} | {"/usr","/usr/bin","/usr/share"})
    # add all ancestor dirs
    alldirs=set()
    for d in dirs:
        parts=d.strip("/").split("/")
        for i in range(1,len(parts)+1): alldirs.add("/"+"/".join(parts[:i]))
    entries=[(d,b"",0o040755) for d in sorted(alldirs)]+[(p,d,m) for p,(d,m) in sorted(files.items())]
    for path,data,mode in entries:
        name=("."+path).encode()+b"\0"
        hdr=f"070701{ino:08x}{mode:08x}{0:08x}{0:08x}{1:08x}{int(time.time()):08x}{len(data):08x}{0:08x}{0:08x}{0:08x}{0:08x}{len(name):08x}{0:08x}".encode()
        out.write(hdr); out.write(name); out.write(b"\0"*((4-(110+len(name))%4)%4))
        out.write(data); out.write(b"\0"*((4-len(data)%4)%4)); ino+=1
    name=b"TRAILER!!!\0"
    hdr=f"070701{0:08x}{0:08x}{0:08x}{0:08x}{1:08x}{0:08x}{0:08x}{0:08x}{0:08x}{0:08x}{0:08x}{len(name):08x}{0:08x}".encode()
    out.write(hdr); out.write(name); out.write(b"\0"*((4-(110+len(name))%4)%4))
    return out.getvalue()
# header builder: entries (tag,type,values) types: 1 CHAR,2 INT8,3 INT16,4 INT32,5 INT64,6 STRING,7 BIN,8 STRING_ARRAY,9 I18NSTRING
def header(entries):
    store=b""; idx=[]
    for tag,typ,vals in entries:
        if typ in (6,9):
            data=vals.encode()+b"\0"; count=1
        elif typ==8:
            data=b"".join(v.encode()+b"\0" for v in vals); count=len(vals)
        elif typ==7:
            data=vals; count=len(vals)
        elif typ==4:
            data=b"".join(struct.pack(">I",v) for v in vals); count=len(vals)
        elif typ==3:
            data=b"".join(struct.pack(">H",v) for v in vals); count=len(vals)
        else: raise ValueError(typ)
        # align
        align={3:2,4:4}.get(typ,1)
        if len(store)%align: store+=b"\0"*(align-len(store)%align)
        idx.append(struct.pack(">IIII",tag,typ,len(store),count)); store+=data
    return b"\x8e\xad\xe8\x01\x00\x00\x00\x00"+struct.pack(">II",len(idx),len(store))+b"".join(idx)+store
for a in APPS:
    files=collect(a)
    payload_raw=cpio(files)
    payload=gzip.compress(payload_raw,9,mtime=0)
    paths=sorted(files)
    dirnames=sorted({str(pathlib.PurePosixPath(p).parent)+"/" for p in paths})
    basenames=[pathlib.PurePosixPath(p).name for p in paths]
    dirindexes=[dirnames.index(str(pathlib.PurePosixPath(p).parent)+"/") for p in paths]
    total=sum(len(d) for d,m in files.values())
    hdr=header([
      (1000,6,a["pkg"]),(1001,6,a["ver"]),(1002,6,a["rel"]),
      (1004,9,a["desc"]),(1005,9,a["desc"]+". Site completo instalado no aparelho: servidor local em 127.0.0.1 e abre no navegador. Chave de IA so na aba."),
      (1006,4,[int(time.time())]),(1007,6,"guca0"),(1009,4,[total]),
      (1014,6,"MIT"),(1016,6,"Education"),(1020,6,"https://humanrights.bio.link/"),
      (1021,6,"linux"),(1022,6,"noarch"),
      (1027,8,paths),(1028,4,[len(files[p][0]) for p in paths]),
      (1030,3,[files[p][1]&0xffff for p in paths]),
      (1033,3,[0]*len(paths)),(1034,4,[int(time.time())]*len(paths)),
      (1035,8,[hashlib.sha256(files[p][0]).hexdigest() for p in paths]),
      (1039,8,["root"]*len(paths)),(1040,8,["root"]*len(paths)),
      (1044,6,f"{a['pkg']}-{a['ver']}-{a['rel']}.src.rpm"),
      (1047,8,[a["pkg"]]),(1048,4,[8]),(1049,8,["python3","xdg-utils","/bin/sh"]),
      (1050,8,["","",""]),(1053,4,[0,0,0]),(1054,8,["python3","xdg-utils","/bin/sh"]),
      (1116,4,dirindexes),(1117,8,basenames),(1118,8,dirnames),
      (1124,6,"cpio"),(1125,6,"gzip"),(1126,6,"9"),
      (5011,4,[8]),  # FILEDIGESTALGO sha256
    ])
    body=hdr+payload
    sig=header([(256,4,[len(body)]),(261,7,hashlib.md5(body).digest()),
                (269,6,hashlib.sha1(body).hexdigest()),(273,6,hashlib.sha256(body).hexdigest()),
                (1007,4,[len(payload_raw)])])
    sig+=b"\0"*((8-len(sig)%8)%8)
    lead=b"\xed\xab\xee\xdb\x03\x00"+struct.pack(">HH",0,1)+a["pkg"].encode().ljust(66,b"\0")[:66]+struct.pack(">HH",1,5)+b"\0"*16
    rpm=lead+sig+body
    outdir=a["repo"]/"opensuse"; outdir.mkdir(exist_ok=True)
    for old in outdir.glob("*.b64*"): old.unlink()  # snapshot velho sai
    fname=f"{a['pkg']}-{a['ver']}-{a['rel']}.noarch.rpm"
    (outdir/(fname+".b64")).write_text(base64.encodebytes(rpm).decode())
    # split tradutor-size
    if len(rpm)>2_000_000:
        data=base64.encodebytes(rpm); (outdir/(fname+".b64")).unlink()
        for i in range(0,len(data),900_000):
            (outdir/f"{fname}.b64.part{i//900_000+1:02d}").write_bytes(data[i:i+900_000])
    sha=hashlib.sha256(rpm).hexdigest()
    (outdir/"SHA256SUMS").write_text(f"{sha}  {fname}\n")
    pathlib.Path(f"/tmp/{fname}").write_bytes(rpm)
    print(fname,len(rpm),sha[:12])

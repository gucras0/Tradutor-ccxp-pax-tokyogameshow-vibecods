Name:           tradutor-livros-rpg
Version:        1.1.0
Release:        1
Summary:        Tradutor de Livros RPG offline no aparelho
License:        AGPL-3.0
URL:            https://humanrights.bio.link/
BuildArch:      noarch
Requires:       python3, xdg-utils

%description
Tradutor de Livros RPG: site completo instalado no aparelho, servidor local em
127.0.0.1:8765 e abre no navegador. Chave de IA so na aba.

%install
mkdir -p %{buildroot}/usr/share/tradutor-livros-rpg %{buildroot}/usr/bin
cp -a ../index.html ../assets %{buildroot}/usr/share/tradutor-livros-rpg/ 2>/dev/null || true

%files
/usr/share/tradutor-livros-rpg
/usr/bin/tradutor-livros-rpg

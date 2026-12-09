# Software livre (critérios FSF/GNU) — celular da ONU e site do UNDP

Pedido do autor (09/12/2026): "tudo tem que ser de acordo com a free
software foundation pra enfiar no celular do cara da ONU e no site do
cara da UNDP".

**Honestidade primeiro:** a Free Software Foundation não certifica nem
endossa projetos arbitrários, e este projeto não tem endosso da FSF nem
do GNU. O que existe é alinhamento verificável com os critérios deles:
as quatro liberdades (usar, estudar, redistribuir, modificar), licença
copyleft de rede (AGPL-3.0) e nenhuma dependência proprietária exigida
para o núcleo funcionar.

## O núcleo é livre

- Código sob **GNU AGPL-3.0** desde a 1.1.44; `LICENSE` é o texto
  oficial integral da GNU. Versões até a 1.1.43 seguem MIT para quem
  as recebeu.
- Oferta de código-fonte visível: rodapé do site ("Código-fonte
  AGPL"), README, e aviso com link da fonte e da licença dentro do
  arquivo-único HTML exportado.
- Bibliotecas e fontes de terceiros: todas livres (Apache-2.0, MIT,
  OFL-1.1; JSZip dual MIT/GPL-3.0), carregadas preguiçosamente do CDN
  só quando o fluxo precisa. Inventário completo em
  [../THIRD-PARTY-LICENSES.md](../THIRD-PARTY-LICENSES.md).
- Traduz **sem nenhum serviço proprietário**: Estação Espacial (sem
  rede), modelo local livre no aparelho, ou Ollama na máquina da
  própria pessoa. Nenhum JavaScript proprietário é exigido para
  traduzir assim.

## Serviços proprietários: opcionais e escolhidos pela pessoa

| Serviço | Quando entra | Como sair |
|---|---|---|
| Provedor de IA (chave da pessoa) | só se colar chave e traduzir | não colar / usar modelo local |
| YouTube (música da banda) | música de fundo ligada (padrão do autor) | botão 🎵 desliga e guarda; desligada, nenhum script do YouTube carrega. Embed é `youtube-nocookie.com` |
| Google Tradutor | só língua de interface fora das 37 próprias | usar uma das 37 (dicionário próprio, offline) |
| Modelo NLLB-200 (CC-BY-NC) / Llama (licença comunitária) | opt-in pesado, com aviso de licença na tela | não ligar; não são software livre e estão ditos como tal |
| Spotify/Patreon | só links | não clicar; nenhum script deles roda |

## Celular (o cara da ONU)

- PWA instalável: `manifest.webmanifest` (nome, ícones 192/512 e
  maskable, `display: standalone`, atalho), service worker com shell
  offline, dicionários das 37 línguas guardados para uso sem rede.
- Android/iOS pelo navegador, sem loja e sem conta; pacotes desktop
  Linux/openSUSE/Windows/macOS no repositório para quem tem computador.
- Limite honesto: instalação e offline completos dependem do
  navegador do aparelho e do espaço livre; reteste de campo no
  Android continua sendo o juiz.

## Site do UNDP (hospedar/embutir)

- **Hospedar:** é HTML/JS estático — qualquer servidor web serve,
  inclusive rede interna sem internet (bibliotecas livres podem ser
  espelhadas localmente; hoje vêm do jsDelivr).
- **Embutir em iframe:** o GitHub Pages não deixa configurar
  `frame-ancestors`/cabeçalhos, então embutir a instância pública
  depende da política do navegador e do site que embute; hospedando a
  própria cópia, o UNDP controla os cabeçalhos. Não prometemos embed
  da instância pública.
- **Obrigação AGPL:** se o UNDP (ou qualquer um) modificar e oferecer
  como serviço de rede, tem que publicar o código-fonte correspondente
  da versão modificada, sob AGPL-3.0, para quem usa o serviço. Usar
  sem modificar: só manter avisos e oferta da fonte.
- **Acessibilidade/i18n:** 37 línguas de interface (guarani em
  segundo, hebraico/árabe RTL), fonte amigável à dislexia opt-in,
  contraste/texto grande/menos movimento, `aria-live` contido na
  prévia. Sem caso revisado por falante, língua é experimental —
  dito em [COBERTURA.md](COBERTURA.md).

## O que não é

- Não é certificado nem endossado pela FSF/GNU/ONU/UNDP.
- Não promete fé pública de tradução juramentada (isso é do tradutor
  público, TPIC).
- Estatísticas públicas são contagem agregada anônima em
  infraestrutura do autor; o site traduz igual sem elas.

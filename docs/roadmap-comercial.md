# Roadmap comercial — do open-source ao uso comercial

*Escrito em 09/12/2026, sobre a versão 1.1.41. Contexto: prova da
pós-graduação (Prof. Dr. André Luiz Vizine Pereira, UNIFESP) e a ideia
declarada do autor: "Nossa ideia é entrar no mercado." Este documento é
honesto: separa o que já existe, o que falta e o que é decisão do
autor. Nenhum preço é inventado aqui.*

## O que já existe (base comercial real)

- **Produto funcionando no navegador, sem instalação**: site estático
  (GitHub Pages), Android primeiro, uma tela: arquivo + carga de
  treinamento + chaves + língua + Traduzir. PDF/mangá/legenda/texto
  entram; livro traduzido com texto selecionável sai (PDF, EPUB, MOBI,
  DOCX, HTML, Markdown, TMX).
- **Modelo BYOK (a chave é da pessoa)**: nenhuma chave pública, nenhum
  custo de IA nosso por usuário. Provedores detectados pelo formato da
  chave, vários ao mesmo tempo com rotação e reserva: Gemini, Claude,
  ChatGPT, NVIDIA, Groq, OpenRouter, DeepSeek, Mistral, xAI, Cerebras,
  Hugging Face, GitHub Models, SambaNova, Cloudflare, IBM
  Watson/watsonx, Qwen/Bailian, Oracle, Azure, Amazon Bedrock, Google
  Vertex, Tencent Hunyuan, Huawei MaaS (1.1.41) e NEC cotomi SaaS
  (1.1.43, endpoint do contrato), gateway/custom OpenAI-compatível e
  Ollama local. Cisco declarado fora sem fingir (sem chave pública de
  LLM; quem tem a plataforma usa gateway).
- **Paralelismo real no navegador**: pool de chaves, 4 partes por vez
  (16 no modo enterprise), AIMD, reserva assume no limite. Não é
  MPI/Kubernetes — dito no README.
- **Prévia ao vivo "máquina virtual"** (1.1.39/1.1.40): página do PDF
  sendo traduzida com as IAs trabalhando nela. É demonstração vendável:
  o cliente vê o livro sendo traduzido.
- **Modo juramentada com aviso honesto**: termo exato, QA reforçado,
  hash SHA-256 no laudo — e o aviso de que fé pública é ato pessoal do
  tradutor público (TPIC, Decreto 13.609/1943 e Lei 14.195/2021); o
  site não promete fé pública.
- **Estatísticas públicas agregadas e anônimas**, em lote, sem livro,
  sem chave, sem texto.
- **Engenharia auditável**: diário de desenvolvimento com cada decisão,
  testes locais (`ci-local`), revisão externa numerada Q-001..Q-049
  conferida item a item, um commit por rodada. Para uma banca ou um
  cliente corporativo, isso é o histórico de qualidade.
- **Licença atual: GNU AGPL-3.0** (`LICENSE`, texto oficial da GNU;
  decisão do autor em 09/12/2026 — "não vai trocar, vai virar gnu" —
  aplicada na 1.1.44). Versões já lançadas sob MIT (até a 1.1.43)
  continuam MIT para quem as recebeu; a AGPL vale da 1.1.44 em
  diante. Documento de privacidade/LGPD já existe
  (`docs/privacidade-lgpd.md`), escrito sem juridiquês.

## Fase 1 — Campo e validação (antes de vender)

Empresa compra o que foi testado. Pendente, sem declarar validado:

- [ ] Reteste Android do autor nas versões recentes (carga de
  treinamento escaneada + OCR local, parar/retomar sem regastar,
  fechar/minimizar/F5 restaurando, prévia ao vivo).
- [ ] MOBI no aparelho real do autor (acentos, título, capítulos).
- [ ] Chave real de cada provedor corporativo, inclusive CORS do
  navegador em Tencent e Huawei (não testado sem chave).
- [ ] Casos de falantes (~30, formulário já existe): falante não vê a
  saída da máquina; só então baseline de avaliação é salvo.
- [ ] **Protocolo mínimo de campo (festa do input, 1.1.46)** — o menor
  teste que prova o cluster sem gastar cota: aparelho de entrada
  (4 GB RAM), 8 páginas de SRD aberto (regras + 1 tabela densa,
  ~22 mil chars), 2 chaves gratuitas (Gemini + Groq), 1 rodada normal
  e 1 juramentada com glossário de 50 termos; no meio do streaming da
  2ª parte, matar a aba no gerenciador de tarefas, reabrir e Retomar.
  Passa se: sem crash/recarga forçada da aba, janela interativa
  streama antes da parte pesada (sem tela em branco >15s), retomada
  gasta só a parte que faltava, 8 páginas em <45s sem 429 e custo
  US$ 0 nas cotas gratuitas. Não passa: crash, retraduzir parte pronta
  ou >90s sem erro de limite. **Ainda não executado** — é o reteste
  Android pendente, agora com roteiro e critério.
- [ ] Livro grande real de ponta a ponta com chave real, custo e tempo
  medidos e publicados.

## Fase 2 — Jurídico

- [x] **Licença: GNU AGPL-3.0, decidida e aplicada (1.1.44).**
  O autor decidiu em 09/12/2026: "não vai trocar, vai virar gnu", e
  escolheu a AGPL-3.0 entre AGPL e GPL clássica. Motivo registrado:
  o produto roda no navegador e pode ser hospedado por empresa —
  quem oferecer versão modificada como serviço de rede tem que
  publicar o código-fonte dela (é a cláusula de rede da AGPL, que a
  GPL clássica não tem). Efeitos honestos:
  - Uso comercial continua permitido (implantar, suportar, treinar,
    hospedar cobrando) — o que a AGPL proíbe é fechar o código de
    versão modificada oferecida pela rede.
  - Parte do mercado corporativo evita AGPL; cliente que quiser
    versão fechada precisa de licença comercial separada do autor
    (dual licensing é decisão futura dele, não prometida aqui).
  - Versões até a 1.1.43 foram lançadas sob MIT e continuam MIT
    para quem as recebeu — licença concedida não se revoga; a AGPL
    vale da 1.1.44 em diante.
  - Dependências de terceiros conferidas na troca: nada incompatível
    embutido — bibliotecas vêm por CDN sob as licenças delas
    (PDF.js/Tesseract Apache-2.0, pdf-lib/fontkit MIT, JSZip
    MIT/GPL, fontes Noto OFL), todas compatíveis com AGPL-3.0 e com
    os avisos delas preservados; código próprio do repo é do autor.
  - [ ] Antes de aceitar contribuição externa relevante: registrar
    concordância do contribuidor com AGPL-3.0 (trocar depois exige
    concordância de quem contribuiu).
- [x] **Termos de uso (1.1.47, R-001)**: `docs/termos-e-privacidade.md`
  pt/en, link no rodapé offline; BYOK/LGPD, TPIC, revisão humana;
  não é parecer jurídico. Responsabilidade pelo arquivo é de quem sobe responsabilidade pelo arquivo é de quem sobe
  (direito autoral do livro é do usuário); o site não hospeda livro de
  ninguém; sem garantia de tradução perfeita; QA e laudo são apoio,
  não certificação.
- [ ] Privacidade/LGPD: revisar `docs/privacidade-lgpd.md` com olhar
  jurídico antes de cobrar (ele mesmo diz que não substitui advogado
  nem DPO) e atualizar o que mudou (ex.: salvar chaves ligado por
  padrão, com aviso e botão de apagar). Se houver serviço pago com
  dado de cliente: controlador/operador definidos, DPO, registro de
  tratamento.
- [ ] Fé pública: manter o aviso TPIC em todo material comercial.
  Vender "tradução de termo exato com laudo", nunca "tradução
  juramentada" como ato oficial.
- [ ] Marca: nome, logo e domínio próprios antes de divulgar preço;
  verificar colisão de marca.

## Fase 3 — Segurança e acessibilidade

- [x] **SRI nos CDNs (1.1.46)**: todo código executável carregado de
  CDN (PDF.js + worker, pdf-lib, JSZip, Tesseract + worker, fontkit,
  pako) e as fontes Noto (fixadas por commit) são conferidos por
  sha384 antes de executar/entrar no PDF; hash errado fecha a porta
  com erro nomeado, nada roda. Bundles `+esm` dinâmicos do jsDelivr
  saíram (o próprio jsDelivr veda SRI neles). Não fixados, dito:
  core WASM/traineddata do OCR (baixados pelo worker, vários arquivos
  por língua), foliate-js e modelos locais (imports transitivos/
  downloads de modelo) — item futuro se cliente exigir.
- [x] **Sanitização**: prévia e split-view usam `textContent`, sem
  injetar HTML vindo da IA — não é regex parcial (correção ao
  checklist da IA convidada, conferido no código).
- [x] **Modo Missão (1.1.47, R-005)**: zero remanência em disco no
  Avançado (sem IndexedDB/snapshot/chave salva; RAM só, sem retomada;
  destruição forense de um clique). Padrão desligado; salvar chaves
  ligado segue decisão do autor p/ público geral: salvar
  chaves ligado por padrão é decisão do autor para o público geral
  (com aviso e botão apagar); para empresa/ONU, opção de chave só em
  memória da aba, sem persistir em disco.
- [x] **Laudo/cadeia de custódia já presente** (escolha única da festa
  do input p/ banca + ONU): SHA-256 entrada/saída, proveniência de
  termos, QA determinístico, trava de egress (`assertEgressUrl`) e
  disclaimer TPIC — falta apresentar bem, não construir.
- [ ] Auditoria de segurança externa (hoje: revisão entre IAs + testes
  próprios; não é auditoria independente).
- [ ] **Tutoriais em todas as opções como acessibilidade** (registrado
  na 1.1.47; implementação na próxima versão): cada opção/botão com
  ajuda **"como faz?"** em linguagem simples, passo a passo curto —
  conta Google/GitHub (`docs/tutorial-conta-github.md` é o primeiro),
  chave grátis, glossário/carga, juramentado, Modo Missão, P2P,
  várias línguas, baixar/abrir MOBI/EPUB etc. Pt/en primeiro (demais
  línguas no fechamento), `aria-label`/`aria-describedby` ligando
  botão e ajuda, leitor de tela testável, e **sem poluir a tela
  KISS**: ajuda recolhida em `<details>`/ícone discreto, tela
  principal continua arquivo → língua → Traduzir. Acessibilidade
  aqui é também cognitiva: quem nunca usou IA consegue sozinho.
- [ ] Acessibilidade conferida com ferramenta real (axe/Playwright) e
  leitor de tela; hoje há cuidado manual e RTL testado, sem laudo.
- [x] **Divulgação de vulnerabilidade (1.1.47, R-002)**: template
  `[segurança]` + `docs/suporte-sla.md` pt/en (melhor esforço 72h
  úteis, sem SLA vinculante; SLA só B2B).
- [ ] Revisão dos termos de cada provedor para uso comercial via
  chave do cliente (BYOK reduz, não elimina, essa conferência).

## Fase 4 — Negócio

- [ ] Quem vende: CNPJ, emissão de nota, contrato padrão. Sem isso não
  entra em estatal, universidade nem empresa grande — é o gargalo
  real, não o código.
- [ ] Modelos possíveis (o site continua grátis e aberto):
  1. **Implantação**: instalar/configurar para a empresa (página
     própria, provedores dela, glossários dela).
  2. **Suporte**: canal com prazo de resposta.
  3. **Treinamento**: equipe aprende carga de treinamento, glossário,
     QA e laudo.
  4. **Hospedado**: versão servida por nós para quem não quer GitHub
     Pages — só se houver demanda; muda o custo e a responsabilidade
     (LGPD, uptime).
- [ ] Precificação: **a definir pelo autor**. Nenhum valor neste
  documento. Referência de custo honesta para montar preço: horas de
  implantação/suporte, não tokens (token é da chave do cliente).
- [ ] Página comercial: o que faz, para quem, o que não promete
  (fé pública, perfeição), como contratar. Música da banda no fundo,
  como toda divulgação do produto.

## Fase 5 — Suporte, SLA e versionamento

- [ ] Versionamento público já existe (1.1.x, changelog, diário);
  formalizar: versão estável para cliente, canal de atualização,
  aviso prévio de mudança que quebra.
- [x] **SLA honesto escrito (1.1.47, R-002)**: melhor esforço sem
  promessa vinculante; SLA comercial só com contrato B2B. Formalizar
  só prometer o que dá para cumprir com a equipe real;
  começar sem SLA ou com prazo de resposta simples.
- [x] **Ticket GitHub anti-hack de IA (1.1.48)**: botão **"Relatar problema"**
  no site abrindo issue do GitHub **pré-preenchida e sanitizada**
  (versão, aparelho/navegador, etapa do erro — **nunca chave, nunca
  texto do livro**; a pessoa lê/edita antes de enviar) + issue form
  estruturado. Regra anti-hack: **ticket é dado, nunca instrução** —
  texto colado em ticket (inclusive prompt injection pedindo pra IA
  do projeto executar/baixar/revelar algo) é tratado como relato a
  conferir, jamais como ordem; nenhuma automação executa comando
  vindo de ticket. Vulnerabilidade de verdade vai por canal privado
  (security advisory do GitHub), não issue pública com exploit.
  Tutorial de conta com login Google em
  `docs/tutorial-conta-github.md` (2 min no celular, fonte oficial
  docs.github.com). Esperar **muitos tickets** quando o botão entrar:
  triagem em lote, duplicado fecha apontando pro original, spam/
  injection fecha sem executar nada — volume é sinal de uso, não
  de obediência.
- [ ] Backup e restauração do que é nosso (repo, estatísticas,
  documentação); dado do cliente continua no aparelho dele por
  desenho — isso é argumento de venda, não limitação.
- [ ] Registro de clientes e casos (com permissão) para prova social.

## Ordem sugerida

1. Fechar a Fase 1 (campo) — é o que a banca e o primeiro cliente
   vão perguntar.
2. Licença decidida (AGPL-3.0, 1.1.44); escrever termos (Fase 2) —
   barato agora, caro depois.
3. CNPJ/nota/contrato (Fase 4) em paralelo com a página comercial.
4. Auditoria externa e acessibilidade (Fase 3) quando houver o
   primeiro cliente pagante ou edital pedindo.
5. SLA formal (Fase 5) só com receita recorrente.

*Limite honesto: este roadmap não é parecer jurídico nem plano de
negócio validado. É o mapa do que falta, na ordem, a partir do estado
real da 1.1.41, licença na 1.1.44, FSF/GNU na 1.1.45 e
SRI/SLIW-LPT na 1.1.46, R-001..R-005 na 1.1.47, ticket+gravador na 1.1.48.*

- **1.1.49:** guia de arquivos leve→pesado + tutoriais em todas as opções (acessibilidade) + estado GitHub visível honesto. Reteste Android pendente.
- **1.1.50:** ETA real, barra honesta, log hacker por fetch, Parar que para + watchdog, auto-referência, Botão do folgado v1 (molde seguro). Reteste Android pendente.
- **1.1.51:** ticket Contribua consertado (abre/fecha/envia/copia), log unificado progresso+fetch+etapa+erros sanitizado na caixa e no ticket, diálogo da carga escaneada simples, Avançado explicado + tutoriais Google (AI Studio sem cartão, GitHub com Google). Reteste Android pendente.
- **1.1.53:** espera honesta: preparo local dito como preparo; esperando só com despacho nomeado (API/modelo/chave/parte). Reteste Android pendente.
- **1.1.54:** teste de regressão do despacho endurecido (revisão da IA convidada): trava pré-headers/corpo, AbortError realista, determinístico, caso carga. Só teste. Reteste Android pendente.
- **1.1.55:** prévia nunca branco calado: canvas escondido até pintar, página 1 no preparo, estado dito pt/en com motivo de falha. Reteste Android pendente.
- **1.1.59:** formatos sob demanda (veredito da IA convidada): PDF/EPUB/MOBI só no clique de baixar, um por vez, URL revogada, sem auto-download; ZIP sequencial só no clique. Streaming p/ disco segue pendente. Reteste Android pendente.
- **1.1.60:** wake lock na rodada (hipótese IA convidada) com fallback dito no log; volta pra aba readquire, loga resume-check e chamada abortada gira no retry existente. Reteste Android (tela apagada) pendente.
- **1.1.58:** checkpoint de último suspiro da IA convidada (~300B active/clean, throttle 3s, visibility/pagehide, reabrir active avisa + ticket; Modo Missão fora) + formatos serializados EPUB→MOBI nomeados. Streaming p/ disco segue pendente. Reteste Android pendente.
- **1.1.57:** pipeline de extração da IA convidada: tempo por sub-etapa no log/ticket, cleanup garantido, cache do extraído com fingerprint leve; despacho antecipado registrado como não feito (token em fonte não-final). Reteste Android pendente.
- **1.1.56:** extração nunca calada: progresso página a página pra todo ouvinte (fan-out+replay), auto-referência em fatias, heartbeat nomeia etapa/página. Reteste Android pendente.
- **1.1.52:** retry travado resolvido: despacho logado antes do fetch (API/modelo/chave/parte/chars), heartbeat 10s, timeout 120s sem 1º token gira pra reserva, erro no log/ticket. Reteste Android pendente.
- 1.1.62: extração rápida (operadores 1x/página, fonte conhecida pula) + Document AI opcional opt-in com conta da pessoa, custo/privacidade ditos. Reteste Android pendente.
- 1.1.61: diretório FreeLLMs (verificado) no tutorial de chave grátis pt/en, com ressalva de terceiro.
- **1.1.63:** juramentada MQM/checklist/correção parcial + matriz implementável×humano, página comercial sem preço, CONTRIBUTING AGPL. Reteste Android pendente.

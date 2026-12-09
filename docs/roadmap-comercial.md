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
- **Licença atual: MIT** (`LICENSE`, guca0 / Rubik's Cube Human
  Rights). Documento de privacidade/LGPD já existe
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
- [ ] Livro grande real de ponta a ponta com chave real, custo e tempo
  medidos e publicados.

## Fase 2 — Jurídico

- [ ] **Licença: decisão do autor.** Hoje é MIT. Alternativas e
  trocas, sem escolher por ele:
  - **MIT (atual)**: qualquer um usa, inclusive comercialmente, sem
    devolver nada. Máxima adoção, mínima proteção contra uma empresa
    fechar uma cópia e vender sem contribuir.
  - **Apache-2.0**: igual liberdade, com concessão expressa de
    patentes e aviso de mudanças. Padrão corporativo; facilita entrar
    em empresa grande.
  - **AGPL-3.0**: quem oferecer como serviço de rede tem que abrir o
    código. Protege contra fechamento, mas afasta parte do mercado
    corporativo e complica uso interno de cliente.
  - Trocar licença depois exige concordância de quem contribuiu;
    decidir cedo é mais barato.
- [ ] Termos de uso: responsabilidade pelo arquivo é de quem sobe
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

- [ ] Auditoria de segurança externa (hoje: revisão entre IAs + testes
  próprios; não é auditoria independente).
- [ ] Acessibilidade conferida com ferramenta real (axe/Playwright) e
  leitor de tela; hoje há cuidado manual e RTL testado, sem laudo.
- [ ] Política de divulgação de vulnerabilidade e canal de contato.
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
- [ ] SLA só prometer o que dá para cumprir com a equipe real;
  começar sem SLA ou com prazo de resposta simples.
- [ ] Backup e restauração do que é nosso (repo, estatísticas,
  documentação); dado do cliente continua no aparelho dele por
  desenho — isso é argumento de venda, não limitação.
- [ ] Registro de clientes e casos (com permissão) para prova social.

## Ordem sugerida

1. Fechar a Fase 1 (campo) — é o que a banca e o primeiro cliente
   vão perguntar.
2. Decidir licença e escrever termos (Fase 2) — barato agora, caro
   depois.
3. CNPJ/nota/contrato (Fase 4) em paralelo com a página comercial.
4. Auditoria externa e acessibilidade (Fase 3) quando houver o
   primeiro cliente pagante ou edital pedindo.
5. SLA formal (Fase 5) só com receita recorrente.

*Limite honesto: este roadmap não é parecer jurídico nem plano de
negócio validado. É o mapa do que falta, na ordem, a partir do estado
real da 1.1.41.*

# Guia Vibe Code 2026 — como usar as IAs

Autoria: Rubik's Cube Human Rights. Ideia do Gustavo (12/12/2026).

> Nas palavras do Gustavo: usar o Google para fazer toda a estrutura do
> projeto; depois usar a Muse para fazer toda a programação; depois,
> todas as dúvidas que a Muse tiver e coisas que ela precisar
> implementar, usar IAs auxiliares — qualquer uma, ou melhor, todas,
> uma de cada vez, até acabar as fichinhas, até conseguir ter o
> projeto pronto.

Este é o método que estamos usando de verdade no Tradutor e na Sala
de Agentes. Software livre, AGPL, sem venda, construído juntos.

## O método em 3 tempos

### 1. Google IA — estrutura do projeto

- Apresentar o projeto com links do repositório (site + raw).
- Pedir o desenho: arquitetura, inventário da verdade, o que é núcleo
  e o que é carga descartável, plano em ordem com dono e prova.
- Separar fato × hipótese × analogia × invenção proibida × não lido
  × o documento não diz. O que ela não leu, ela declara "não lido".
- Estrutura não é prova: desenho bonito não prova campo, calor,
  economia nem livro grande fechando.

### 2. Muse — programação

- Auditar cada afirmação no código real, arquivo e linha, antes de
  aplicar. Parecer de IA externa não é ordem; quem decide é a pessoa.
- Uma mudança por vez no bleeding edge, atrás de flag desligada,
  com backup, teste vermelho → verde sem rede, CI local e diário de
  desenvolvimento com problema, decisão, alternativas, testes e
  limites.
- Publicar só quando a pessoa manda. Estável é canal decidido pela
  pessoa, não validação no aparelho.
- Nunca apagar livro, progresso, pending, chave ou modelo para
  "resolver" atualização. Livro restrito nunca sai do aparelho.
  Chave só no campo do site, nunca em chat.

### 3. IAs auxiliares — dúvidas e implementação, uma de cada vez

- Rodízio: Grok, OpenAI, Nemotron, Google IA e as outras que a
  pessoa trouxer — uma de cada vez, até acabar as fichinhas
  (a cota gratuita de cada uma), até o projeto ficar pronto.
- Cada pergunta no tamanho padrão: resumo do roadmap, já respondido
  sem repetir, o que faltou/não lido, pergunta específica e "por
  favor" para ler a documentação oficial nomeada antes de responder.
- Sempre perguntar: "o que a gente não está vendo nesse negócio?"
- Resposta que chega vira registro no diário com correções: o que já
  existe, o que é hipótese, o que não entra. Consenso de IA não é
  prova; prova é código, medição e campo no aparelho real, frio,
  sem benchmark queimando o celular.
- Acabou a fichinha de uma, passa para a próxima. A pessoa cola a
  resposta, a Muse audita e já prepara a próxima pergunta sem
  esperar pedir.

### 4. PR-Agent — revisor aberto de pull request, no copia e cola

O PR-Agent é software livre (MIT) que revisa pull request no
GitHub: lê a diferença do código e comenta no próprio PR. Ele
**não conversa, não programa e não faz merge** — quem programa é
a Muse, quem decide é a pessoa. Ele é mais uma vidente, só que
mora dentro do GitHub e responde no PR. Documentação oficial:
https://docs.pr-agent.ai/installation/github/ e código:
https://github.com/The-PR-Agent/pr-agent

O jeito de trabalhar é o mesmo daqui: a Muse diz exatamente o
que copiar e onde colar, a pessoa cola no celular, e a resposta
volta para a Muse auditar. Ninguém precisa decorar nada.

| A Muse entrega | A pessoa cola onde |
|---|---|
| O arquivo de workflow pronto (abaixo) | GitHub do repositório → criar arquivo `.github/workflows/pr_agent.yml` → colar tudo → confirmar |
| O nome do segredo (`GEMINI_API_KEY`) | GitHub → Settings → Secrets and variables → Actions → New repository secret → nome e chave da própria pessoa |
| Um comando (`/review`, `/describe`, `/improve`, `/ask "..."`) | Comentário do pull request que quer revisar |
| A pergunta para a próxima IA | A IA que a Muse indicar, uma de cada vez |

A chave é da própria pessoa, gratuita quando o provedor oferece
cota gratuita, e vai **só no segredo do GitHub** — nunca no chat,
nunca no código, nunca no site. O `GITHUB_TOKEN` o GitHub cria
sozinho; só precisa passar no arquivo como no exemplo.

> **AVISO — nunca cole a chave real no arquivo YAML.** No YAML
> vai só a referência `${{ secrets.GEMINI_API_KEY }}`. A chave
> de verdade vai somente no segredo do GitHub (Settings →
> Secrets and variables → Actions). Se a chave real entrar no
> arquivo e for commitada, ela fica pública no histórico:
> revogue na hora e crie outra. No celular, cuidado redobrado:
> colar pode quebrar a indentação (espaços no começo da linha)
> do YAML e o workflow para de rodar — confira linha por linha
> antes de confirmar, e nunca cole a chave no chat para
> "conferir".

Exemplo pronto para colar, usando Gemini (troque o modelo pelo
que a sua chave alcança; confira o nome atual na documentação
oficial antes, porque modelo muda):

```yaml
name: PR Agent
on:
  pull_request:
    types: [opened, reopened, ready_for_review]
  issue_comment:
jobs:
  pr_agent_job:
    if: ${{ github.event.sender.type != 'Bot' }}
    runs-on: ubuntu-latest
    permissions:
      contents: read
      issues: write
      pull-requests: write
    steps:
      - name: PR Agent action step
        uses: the-pr-agent/pr-agent@main
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          config.model: "gemini/gemini-3.8-flash"
          config.fallback_models: '[]'
          GOOGLE_AI_STUDIO.GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}
          github_action_config.auto_review: "true"
          github_action_config.auto_describe: "true"
          github_action_config.auto_improve: "true"
```

Com chave OpenAI, o segredo se chama `OPENAI_KEY` e a linha do
modelo sai, porque OpenAI é o padrão. Outros provedores (Groq,
OpenRouter e demais) seguem a página oficial de troca de modelo:
https://docs.pr-agent.ai/usage-guide/changing_a_model/

Depois de colar o arquivo e o segredo, a mudança precisa entrar
na branch principal. No próximo pull request aberto, o PR-Agent
comenta sozinho a revisão; e a qualquer hora a pessoa pode
comentar no PR: `/review` (revisar), `/describe` (descrever),
`/improve` (sugerir correção) ou `/ask "sua pergunta"`.

Cuidados da comunidade do software livre:

- Revisão automática gasta a cota da chave de quem configurou.
  Cada projeto usa a chave do seu dono; ninguém embute chave no
  repositório público.
- Pull request vindo de fork não enxerga segredo no evento comum,
  e isso é proteção, não defeito. O evento que enxerga segredo
  (`pull_request_target`) exige cuidado redobrado: nunca executar
  código do PR no mesmo trabalho que tem segredo. Na dúvida, a
  Muse lê a documentação oficial antes e a pessoa decide.
- Achado do PR-Agent é parecer, não ordem: a Muse confere no
  código real, arquivo e linha, antes de aplicar qualquer patch,
  igual às outras IAs auxiliares.
- Fixar uma versão em vez de `@main` deixa o comportamento
  previsível; a Muse confere a versão atual na documentação
  oficial no dia de configurar.
- Aqui no Tradutor o PR-Agent ainda **não está instalado**: este
  trecho é o caminho pronto para a comunidade e para quando o
  dono decidir ligar, com campo e auditoria depois.

## Regras que seguram o método

- Sem mentir: não inventar número, limite, temperatura, tempo,
  economia ou leitura que não aconteceu.
- Intenção → solicitada → desfecho; pending nunca some nem subtrai;
  missing nunca é sucesso; confirma só depois de gravar.
- Um botão, sem ajuda e sem PC: o objetivo é o cara da biqueira
  voltar a ler.
- Isso conta como treinamento de modelo nas palavras do Gustavo:
  perguntar, anotar, aprender tudo, cobrir todas as falhas e
  melhorar o bleeding edge sem queimar o aparelho. Não é prova de
  treino de pesos de modelo.

## Links

- Tradutor: https://gucras0.github.io/Tradutor-ccxp-pax-tokyogameshow-vibecods/
- Sala de Agentes: https://gucras0.github.io/sala-de-agentes/chat.html
- Roadmap — aplicado e falta: [roadmap-aplicado-e-falta-20261212.md](roadmap-aplicado-e-falta-20261212.md)
- Todas as questões — resolver: [todas-questoes-20261212.md](todas-questoes-20261212.md)

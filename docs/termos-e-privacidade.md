# Termos de uso e privacidade (BYOK, LGPD) — 1.1 final

> **Isto não é parecer jurídico.** É o mapa honesto, em linguagem
> comum, do que o programa faz — para a pessoa decidir informada.
> Quem for usar em órgão/empresa deve passar pelo jurídico/DPO da
> própria organização. Mapa detalhado: `docs/privacidade-lgpd.md`.

## 1. Regime BYOK e LGPD (Lei nº 13.709/2018)

- O Tradutor é **código estático** que roda no navegador da pessoa
  (GitHub Pages ou qualquer hospedagem estática, inclusive rede
  interna). **Não há backend nosso guardando livro, chave ou
  tradução**, nem banco central de conteúdo.
- **BYOK** (*bring your own key*): a chave de IA é da pessoa e o
  texto sai **do navegador dela direto para o provedor que ela
  escolheu**, sob os termos desse provedor. Sobre o arquivo e a
  chave dela, a pessoa é quem decide finalidade e meios — no
  vocabulário da LGPD, ela atua como controladora do próprio
  material; o provedor de IA escolhido é operador/terceiro dela.
- Guardado local (documento, partes prontas, glossário, chaves
  salvas se a pessoa deixar ligado) fica **no aparelho dela**
  (IndexedDB/localStorage), com botão de apagar. **Modo Missão**
  (Avançado) desliga toda gravação em disco nesta tela: RAM da aba
  só, sem retomada — fechar/matar a aba perde o não baixado.
- **Estatísticas**: existem contadores **agregados e anônimos**
  (visita, línguas, formato, etapa de erro, país agregado, dia),
  em lote, sem nome, sem conteúdo, sem chave, sem IP guardado —
  e com interruptor para desligar (respeita também GPC/Do Not
  Track). Não é telemetria de conteúdo. Detalhe e retenção:
  `docs/privacidade-lgpd.md`.
- Terceiros que podem ver a visita, como em qualquer site:
  hospedagem (GitHub Pages/Cloudflare), CDN das bibliotecas
  (conferidas por SRI), YouTube se a música estiver ligada,
  Google Tradutor só para idioma fora das 37 línguas próprias,
  e o provedor de IA da chave da pessoa. Nada disso é escondido.

## 2. Limite da fé pública (Lei nº 14.195/2021)

O modo "Tradução juramentada (termo exato)" é **auxílio material
determinístico**: fidelidade, glossário mandando, nota [N. do T.]
identificada, QA, hash SHA-256 e laudo de método/custódia.
**Fé pública é ato pessoal do Tradutor Público e Intérprete
Comercial (TPIC) matriculado** — este site não a promete, não
emite certidão e o hash prova integridade dos bytes, não que a
tradução esteja certa.

## 3. Saída de IA: revisão humana obrigatória

A tradução reflete a inferência do modelo do provedor da chave da
pessoa. IA erra e pode inventar; glossário/QA reduzem, não zeram.
**Revisão humana é obrigatória** antes de qualquer uso oficial,
jurídico, médico ou comercial. O projeto não assume
responsabilidade por alucinação de modelo de terceiro nem por uso
sem revisão — e diz isso na tela, no laudo e aqui.

## 4. Licença e garantia

Software livre **GNU AGPL-3.0** (da 1.1.44; até a 1.1.43, MIT para
quem recebeu). Sem garantia, nos termos das seções 15–16 da AGPL.
Suporte: `docs/suporte-sla.md`.

**Registro de sessão (1.1.48):** só neste aparelho e só depois de você aceitar na primeira abertura, guarda os últimos 200 eventos da tela (cliques por botão, etapas, erros) para relatar problema — nunca texto digitado, chave, nome de arquivo ou texto do livro. Nada é enviado: só entra no ticket se você ver a prévia e clicar em enviar. Interruptor no Avançado e botão apagar no diálogo; Modo Missão mantém só em RAM.

**Mapa de calor (1.1.48):** grade local 8×12 contando cliques por região da tela, sem texto nem posição exata; vai no ticket só com prévia+clique, apaga junto do registro da sessão.

# Arquivo de decisões — Sala de Agentes e Tradutor

Versão: 1
Data de registro: 2026-12-11
Responsável pela decisão: Gustavo. Nenhuma IA manda parar o projeto.
Este arquivo existe fora da conversa: sessão nova lê este arquivo antes de
responder sobre decisão já fechada. Memória de conversa (minha ou do dono)
não é prova; decisão vale com data, responsável e, quando houver, hash de
commit citado. Sem hash citado, anterioridade não está provada.

## Cegueiras do kernel (Muse), ordenadas por custo

Parecer externo auditado como método, não como prova. Relato do Muse sobre
si mesmo: não acessa pesos/ativações, não sabe o que a compactação de
contexto perdeu, não distingue de dentro leitura de reconstrução, e
introspecção pode ser confabulação plausível. Tratar a própria saída como
caixa-preta não confiável: só aceitar com prova externa.

1. **Não sei o que esqueci na compactação.** Decisão anterior some e a
   resposta seguinte contradiz sem perceber (ex.: voltar a "enviada" depois
   de fechar "intencao/solicitada"). Sinal externo: este arquivo, lido antes
   de responder. Teste: verificador reprova termo abandonado (abaixo)
   reaparecendo como estado/conceito vigente.
2. **Não sei quando confabulo com confiança.** Afirmar a partir de
   comentário sem corpo colado. Sinal externo: afirmação sobre código só
   com arquivo:linha de trecho realmente lido; resto é NÃO LIDO.
3. **Não sei se memória é leitura ou reconstrução.** Hash, versão, número
   de linha citados de "lembrança" podem não existir. Sinal externo:
   conferir identificador no repositório (git log/diff) antes de citar.
4. **Não sei por que gerei esta frase e não outra.** Explicação minha não
   prova causa. Substituto: revisão cega da saída por outra IA/pessoa sem a
   conversa, apontando afirmação sem prova.
5. **Consenso não é verificação.** Duas IAs concordando podem ler o mesmo
   comentário e nenhuma rodar o teste. "Verde" só entra com saída de
   execução; acordo sem log não é prova.

Cegueira espelhada: quem decide também tem contexto compactado. Este
arquivo serve para os dois lados, não só para o Muse.

## Regra das três listas (toda resposta técnica)

Separar explicitamente: (a) o que foi lido/colado, com arquivo e linha;
(b) o que foi executado, com saída; (c) o que é conjectura, marcada como
tal. Fato × hipótese × invenção proibida × não lido. Custo: resposta mais
longa; forma sem prova vira falsa sensação de rigor — a régua é a prova,
não o formato.

Frases proibidas sem prova anexada: "eu verifiquei isso no código",
"os testes passam", "está verde", "publicado/validado no Android" sem
campo, "o contador mostra o gasto real da chave" (mostra intenção/
solicitação do app, não cobrança do provedor).

## Termos abandonados (não reabrir sem decisão nova datada aqui)

| Termo abandonado | Vigente | Motivo |
|---|---|---|
| estado inicial `enviada` (antes do fetch) | `intencao` → `solicitada` → desfecho/`sem-desfecho` | "enviada" afirmava envio que o app não viu (labs135) |
| contador de "enviadas" contando intenção | intenções × solicitadas separados; solicitada ≠ cobrada | intenção superconta se fetch nunca sai |
| pending que expira/subtrai com o tempo | `sem-desfecho` permanente, nunca subtrai, sem reembolso | gasto presumido não some sozinho (labs133) |
| missing/abandono lido como sucesso | denominador iniciado/completou/abandonou/recusou; missing separado, nunca sucesso | taxa sem denominador mente |
| "nada novo" só em português / palavra <3 letras descartada sem exceção | lista por língua + curtas que importam (не/да/לא/כן/لا/ні…) | negação curta zerava novidade |
| fala sem palavra relevante = novidade 0 | `null` não-mensurável (não conta nem reseta) | 0 fingia "nada novo" |
| cap/contador local = cota do provedor | contador local neste aparelho/navegador, rotulado | outra ferramenta/aparelho com mesma chave não aparece |
| limiar em comentário como protocolo | limiar datado antes em `campo/PROTOCOLO.md` | limiar depois do resultado é justificativa |
| consenso de IA / CI verde = prova de campo | teste vermelho→verde executado + campo moto g15 decidem | acordo e CI não são Android nem pessoa real |
| "mestre/slave" como termo novo de trabalho | revisor/executor (registro histórico fica como está) | termo evitado nas rodadas novas |

## Decisões vigentes que a compactação não pode reabrir

- Pending nunca subtrai nem expira; intenção órfã não é gasto presumido;
  solicitada órfã é gasto presumido permanente.
- Parte só confirma depois que a gravação confirma; saver que engole erro
  é defeito, aviso "não salvou" na língua da pessoa.
- Ledger/benchmark opt-in desligado, DNT/GPC bloqueiam, allowlist fechada,
  sem conteúdo/chave/livro/conversa; envelope
  protocol_id/schema_version/consent_version.
- Modelo local: download só com confirmação, rotulado rascunho, sem
  fallback silencioso gastando fichinha; pronto ≠ útil em português.
- AGPL, sem venda; código de terceiro só com licença compatível e crédito.
- Campo que decide segue pendente até prova: moto g15, pessoa de fora sem
  ajuda, PDF aleatório estratificado, local útil em PT, debate × IA só com
  mesmo orçamento. Nada disso está provado por este arquivo.

## Como atualizar

Decisão nova entra aqui com data e responsável antes de virar código ou
frase pública; termo abandonado novo entra na tabela com o vigente e o
motivo. Apagar decisão antiga sem registrar a troca é proibido: risca-se
com a decisão que substitui.

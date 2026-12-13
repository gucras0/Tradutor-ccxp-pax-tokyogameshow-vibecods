# Tradutor de Livros RPG — instruções permanentes

Site estático AGPL-3.0 no GitHub Pages, sem servidor, para
celular fraco (Moto G15, 4 GB RAM, Android, sem PC). O dono
decide; agentes propõem em PR, nunca fazem merge, nunca
fecham ticket, nunca publicam sozinhos.

Antes de codar, leia docs/diario-de-desenvolvimento.md (topo
= estado atual) e docs/ROADMAP.md. Declare o que leu.
Não lido é NÃO LIDO, não medido é NÃO MEDIDO, não provado em
campo é NÃO PROVADO. Nunca invente linha, função, teste,
medição ou resultado.

Regras invioláveis:
- Parte pronta só após guardada/confirmada; Retomar só o que
  falta, nunca regastar chamada em parte pronta.
- Faltando nunca é sucesso; uso desconhecido nunca é zero;
  erro nunca é falso sucesso; estado nunca some em silêncio.
- Livro restrito/pessoal nunca sai do aparelho. Chave de IA
  só no campo do site; nunca em código, log, ticket ou PR.
- Logs visíveis são o produto; rodapé/links expandidos sem
  "ver mais"; KISS e acessibilidade sempre.
- Nunca mandar limpar "dados do site".
- Limite de 100 MB por arquivo; saídas PDF, EPUB e MOBI.
  AGPL sem venda, sem tier, sem vantagem paga.
- Decisões do dono (não decidir sozinho): teto global de
  chamadas, teto cumulativo de reparo, política D+/E do
  reparo, botão de reparo, salvar chave por padrão.

Método: sintoma → reprodução (mock vermelho) → evidência →
menor patch → mock verde → suíte inteira (node ci-local.mjs;
npm ci antes se faltar dependência de teste) → entrada no
diário de desenvolvimento (problema, decisão, alternativas,
implementação, testes, limites) → PR em português simples
dizendo o que os testes provam e o que segue NÃO PROVADO.
Ticket só fecha com campo frio no aparelho + OK do dono.
Uma frente por vez; sem frente nova por hipótese.

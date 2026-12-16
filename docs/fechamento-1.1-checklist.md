# Fechamento da versão 1.1 final — checklist

> **OBSOLETO como estado atual (auditoria Google 22, 16/12/2026):**
> o "fechado em 08/12" abaixo é histórico. Em 16/12/2026 há
> tickets abertos (71 Tradutor / 10 Sala na última conferência) e
> campo frio, Kindle, pessoa de fora e falante de guarani seguem
> NÃO PROVADOS. Produto fechado só com correção + prova + palavra
> do Gustavo. Histórico preservado, sem apagar.

> **Fechado em 08/12/2026** por decisão do Gustavo (“fechamos o produto”).
> Itens de campo abaixo seguem como validação da comunidade.
> / Closed 2026-12-08 by Gustavo; field items remain community validation.

## Antes de fechar / Before closing

- [ ] Teste de campo no Android real: adicionar livro, minimizar/F5,
      voltar com documento e lugar restaurados.
- [ ] Traduzir parcial, parar, ver “▶ Retomar a tradução”, continuar
      sem regastar; clicar Traduzir de novo nunca recomeça do zero.
- [ ] Passar da página 20 sem travar; chave salva reabre; chave real
      de provedor corporativo/Qwen (CORS incluído).
- [ ] MOBI de teste abre no dispositivo MOBI; EPUB abre em Kindle/Kobo.
- [ ] Caixa de ferramentas de PDF (branch experimental) com PDF real.
- [ ] Pacotes desktop instalando em máquina real (Linux/Windows/macOS).
- [ ] ~30 casos revisados por falante (sem ver saída da máquina) e só
      então salvar a linha de base da avaliação com `--salvar`.
- [ ] Mascaramento reversível LGPD opt-in (pendente; TMX/TBX na carga
      entrou no labs63).
- [ ] Tradução total da interface/documentação nas 37 línguas, de uma
      vez, no ritual de fechamento (durante o desenvolvimento: pt/en).
- [ ] README final nas 37 línguas, manifesto intacto em todas.
- [ ] Reescrita limpa final do código, testes verdes, backup.
- [ ] Agradecimento a todas as IAs consultadas nos arquivos/README.

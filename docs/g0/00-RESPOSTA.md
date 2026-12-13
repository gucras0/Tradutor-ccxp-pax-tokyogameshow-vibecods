# 00-RESPOSTA — Conferente pós-campo do G0 (modelo corrigido, antes de classificar)

**Papel:** conferente. Não executo campo, não finjo execução, não peço chave, livro restrito, nome completo, prompt privado nem dado pessoal.
**Estado:** correções incorporadas. Bruto **NÃO LIDO**. Nada classificado.
**Sanitização:** se qualquer segredo aparecer, paro, aviso onde (print/linha/campo) sem reproduzir conteúdo e não classifico até sanitizar.

---

## 1. Modelo do bruto v2 (campo a campo)

Todo campo está sempre presente. Valor possível além do dado: `NÃO DISPONÍVEL`, `NÃO MEDIDO` ou `NÃO APLICÁVEL` (este com ponto de parada). Campo omitido é ambíguo. Cada bloco guarda **FATO** separado de **CLASSIFICAÇÃO**.

### B0. Data e hora
- B0.1 Início (data/hora)
- B0.2 Fim (data/hora)

### B1. Identidade em dois tempos (alvo: v1.1.243)
- B1.1 Rodapé antes do clique: texto/versão
- B1.2 Rodapé legível: sim/não
- B1.3 Primeira linha da rodada: texto/versão (esperado "rodada v1.1.243")
- B1.4 Primeira linha legível: sim/não
- B1.5 Versão observada no rodapé
- B1.6 Versão observada na rodada
- B1.7 Comparação com o alvo (só fato: igual/diferente/ilegível)

### B2. Conformidade
- B2.1 Outras abas do Tradutor fechadas: sim/não
- B2.2 Só a fixture na lista (sem apagar guardado/chaves): sim/não
- B2.3 Fixture usada: nome exato (esperado `g0-fixture-hello-world.pdf`)
- B2.4 Hash/tamanho da fixture verificados no aparelho: sim/não (não alego verificação que não houve)
- B2.5 Uma língua só, inglês → português brasileiro: sim/não
- B2.6 Referência vazia: sim/não
- B2.7 Cliques e reload: contagem/descrição
- B2.8 Segunda execução: sim/não
- B2.9 Montar não clicado: sim/não
- B2.10 Watson evitado: sim/não
- B2.11 Apagar guardado não tocado: sim/não
- B2.12 Restaurar não tocado: sim/não

### B3. Extras nomeados (um por um: desligado / ligado / NÃO DISPONÍVEL)
B3.1 Juramentada · B3.2 Espelho ONU · B3.3 OCR local · B3.4 Consenso · B3.5 Pivotamento · B3.6 Enterprise · B3.7 Várias línguas · B3.8 Estação Espacial · B3.9 Modelo local · B3.10 Comparar IAs · B3.11 IA Labs documento

### B4. Estado antes
- B4.1 Cópia progresso: salva / ausente-não apareceu / não salva
- B4.2 Caixa guardada: presente / não
- B4.3 Botão inicial, texto exato: "▶ Começar a traduzir" ou "▶ Retomar…" (nome inteiro). **Retomar = parar e registrar.**
- B4.4 Chaves no pool: só se a tela mostrar, sem expor chave (quantidade/estado)
- B4.5 Cota viva conhecida: sim/não (sem pedir valor)

### B5. Janela
- B5.1 Início da execução (marca/linha)
- B5.2 Fim da execução (marca/linha)
- B5.3 Janela única determinável: sim/não. **Se não, G0-B = NÃO MEDIDO.**

### B6. G0-B (consumo)
- B6.1 Quantidade de linhas "⇢ despacho" dentro da janela
- B6.2 Linhas, na ordem
- B6.3 Fonte da contagem
- B6.4 Contador inicial
- B6.5 Contador final
- B6.6 Delta (só se B6.4 e B6.5 comparáveis)
- B6.7 Despachos observados (instrumento próprio)
- B6.8 Fetches reais (instrumento próprio)
- B6.9 tentativasTotais (instrumento próprio)
- B6.10 Ordem e quantidade de retry / reserva / reparo / consenso / hedge / comparação / IA Labs / IAM, quando o log permitir
- B6.11 Tokens/usage, ou NÃO MEDIDO

### B7. Contexto sem segredo
- B7.1 Provedor/modelo (sem chave)
- B7.2 Reparo-resumo: presente / ausente (ausência não reprova sozinha)
- B7.3 Erro sanitizado, se houver

### B8. PDF item a item (um item não substitui outro)
- B8.1 Gerado
- B8.2 Mensagem vista: "PDF pronto" / "PDF parcial pronto" / nenhuma / outra (transcrita)
- B8.3 Botão em "Baixar um formato por vez"
- B8.4 ZIP baixado sem querer
- B8.5 pdfPath: disponível / NÃO DISPONÍVEL
- B8.6 Bytes: disponível e quantidade / NÃO DISPONÍVEL
- B8.7 Download efetivo
- B8.8 Nome exato do PDF
- B8.9 Onde foi achado
- B8.10 Abriu
- B8.11 Página corresponde
- B8.12 Sentido mínimo: "Olá, mundo. A porta azul está aberta."

### B9. Ambiente
- B9.1 Aparelho
- B9.2 Navegador e versão, se souber
- B9.3 Celular frio/carregado
- B9.4 Calor/bateria
- B9.5 Esquentou / travou / doeu

### B10. Registro e segurança
- B10.1 Log sanitizado guardado: sim/não
- B10.2 Inspeção anti-segredo feita: sim/não (sem reproduzir segredo)

---

## 2. Checklist sem agrupar (uma marca por item)

Marcar cada linha como PRESENTE ou FALTANDO no print/log recebido. Cada FALTANDO vira `NÃO DISPONÍVEL` ou `NÃO MEDIDO` no relatório, nunca valor presumido.

| Item | Presente | Faltando |
|---|---|---|
| B0.1 Início | ☐ | ☐ |
| B0.2 Fim | ☐ | ☐ |
| B1.1 Rodapé antes do clique | ☐ | ☐ |
| B1.2 Rodapé legível | ☐ | ☐ |
| B1.3 Primeira linha da rodada | ☐ | ☐ |
| B1.4 Primeira linha legível | ☐ | ☐ |
| B1.5 Versão no rodapé | ☐ | ☐ |
| B1.6 Versão na rodada | ☐ | ☐ |
| B2.1 Outras abas fechadas | ☐ | ☐ |
| B2.2 Só a fixture na lista | ☐ | ☐ |
| B2.3 Nome da fixture | ☐ | ☐ |
| B2.4 Hash/tamanho verificados | ☐ | ☐ |
| B2.5 Língua única en→pt-BR | ☐ | ☐ |
| B2.6 Referência vazia | ☐ | ☐ |
| B2.7 Cliques/reload | ☐ | ☐ |
| B2.8 Segunda execução | ☐ | ☐ |
| B2.9 Montar não clicado | ☐ | ☐ |
| B2.10 Watson evitado | ☐ | ☐ |
| B2.11 Apagar guardado não tocado | ☐ | ☐ |
| B2.12 Restaurar não tocado | ☐ | ☐ |
| B3.1 Juramentada | ☐ | ☐ |
| B3.2 Espelho ONU | ☐ | ☐ |
| B3.3 OCR local | ☐ | ☐ |
| B3.4 Consenso | ☐ | ☐ |
| B3.5 Pivotamento | ☐ | ☐ |
| B3.6 Enterprise | ☐ | ☐ |
| B3.7 Várias línguas | ☐ | ☐ |
| B3.8 Estação Espacial | ☐ | ☐ |
| B3.9 Modelo local | ☐ | ☐ |
| B3.10 Comparar IAs | ☐ | ☐ |
| B3.11 IA Labs documento | ☐ | ☐ |
| B4.1 Cópia progresso | ☐ | ☐ |
| B4.2 Caixa guardada | ☐ | ☐ |
| B4.3 Botão inicial exato | ☐ | ☐ |
| B4.4 Chaves no pool (sem expor) | ☐ | ☐ |
| B4.5 Cota viva conhecida | ☐ | ☐ |
| B5.1 Início da janela | ☐ | ☐ |
| B5.2 Fim da janela | ☐ | ☐ |
| B5.3 Janela única determinável | ☐ | ☐ |
| B6.1 Quantidade de "⇢ despacho" | ☐ | ☐ |
| B6.2 Linhas na ordem | ☐ | ☐ |
| B6.3 Fonte da contagem | ☐ | ☐ |
| B6.4 Contador inicial | ☐ | ☐ |
| B6.5 Contador final | ☐ | ☐ |
| B6.6 Delta | ☐ | ☐ |
| B6.7 Despachos observados | ☐ | ☐ |
| B6.8 Fetches reais | ☐ | ☐ |
| B6.9 tentativasTotais | ☐ | ☐ |
| B6.10 Retry/reserva/reparo/consenso/hedge/comparação/IA Labs/IAM | ☐ | ☐ |
| B6.11 Tokens/usage | ☐ | ☐ |
| B7.1 Provedor/modelo | ☐ | ☐ |
| B7.2 Reparo-resumo | ☐ | ☐ |
| B7.3 Erro sanitizado | ☐ | ☐ |
| B8.1 PDF gerado | ☐ | ☐ |
| B8.2 Mensagem vista | ☐ | ☐ |
| B8.3 Botão "Baixar um formato por vez" | ☐ | ☐ |
| B8.4 ZIP sem querer | ☐ | ☐ |
| B8.5 pdfPath | ☐ | ☐ |
| B8.6 Bytes | ☐ | ☐ |
| B8.7 Download efetivo | ☐ | ☐ |
| B8.8 Nome exato do PDF | ☐ | ☐ |
| B8.9 Onde foi achado | ☐ | ☐ |
| B8.10 Abriu | ☐ | ☐ |
| B8.11 Página corresponde | ☐ | ☐ |
| B8.12 Sentido mínimo | ☐ | ☐ |
| B9.1 Aparelho | ☐ | ☐ |
| B9.2 Navegador e versão | ☐ | ☐ |
| B9.3 Frio/carregado | ☐ | ☐ |
| B9.4 Calor/bateria | ☐ | ☐ |
| B9.5 Esquentou/travou/doeu | ☐ | ☐ |
| B10.1 Log sanitizado guardado | ☐ | ☐ |
| B10.2 Inspeção anti-segredo | ☐ | ☐ |

---

## 3. Régua (congelada antes do bruto)

Ordem fixa: **identidade → G0-A operacional → G0-B consumo → lacunas/anomalias → decisão sugerida.**

**Identidade (trava separada)**
- Esperado: rodapé v1.1.243 antes do clique e primeira linha "rodada v1.1.243".
- Rodapé velho, ausente ou ilegível = **parar sem G0**; execução não válida como prova.
- Rodapé novo com rodada velha = **G0 NOK de identidade do artefato**; preservar e parar.
- Nunca mandar limpar dados do site. Nova execução só como **G0-002** com motivo explícito, sem apagar a primeira.

**G0-A operacional** — OK somente se: abrir, traduzir a fixture, baixar o PDF, reabrir, conferir o sentido mínimo "Olá, mundo. A porta azul está aberta." e não haver vazamento. Identidade OK sozinha não torna G0-A OK. Item ausente = NÃO DISPONÍVEL ou NÃO DETERMINADO, nunca OK inventado e nem defeito sozinho. G0-A NOK ganha classe: BOOT, INPUT, EXECUTION, BUDGET, STATE, OUTPUT, SECURITY, ENVIRONMENT ou UNKNOWN.

**G0-B consumo**
- OK somente com **exatamente 1** linha "⇢ despacho" dentro da janela.
- Mais de 1 = NOK, mesmo retry na mesma parte ou reparo/consenso/hedge. A causa é classificada depois, sem converter 2 em 1 e sem virar defeito automaticamente.
- Log insuficiente ou janela indeterminável = NÃO MEDIDO.
- Zero despacho com tradução pronta = anomalia; causa NÃO DETERMINADA sem evidência.
- Delta só com contador inicial e final comparáveis. Despachos observados ≠ fetches reais ≠ tentativasTotais.
- G0-A OK + G0-B NOK ou NÃO MEDIDO **não libera Retomar grande**.

**Geral e decisão**
- Minha decisão é apenas sugerida; quem decide é Gustavo.
- G0 geral OK só autoriza analisar e Gustavo decidir. Não libera Retomar grande, não publica, não fecha ticket.
- Violação de protocolo = fora da régua / NÃO DETERMINADO.
- Vazamento = bloqueio imediato; sanitizar antes de compartilhar; classe SECURITY só quando a origem estiver demonstrada, sem reproduzir conteúdo.

---

## 4. Declarações

- **NÃO LIDO:** o bruto.
- **NÃO MEDIDO:** G0-A e G0-B.
- **NÃO PUBLICADO:** nada foi publicado.
- **NÃO PROVADO:** identidade, conformidade, consumo e PDF; sem bruto, nada se prova.

---

## 5. Formato da entrega quando o bruto chegar

Fatos separados da classificação; checklist item a item; identidade; G0-A; G0-B; geral; lacunas/anomalias; causa identificada ou NÃO DETERMINADA; próximo passo único sugerido. Fecho com o quadro e a próxima vidente.

**Quadro (hoje)**

| Fazendo agora | A fazer | Bloqueado / decisão do Gustavo |
|---|---|---|
| Modelo v2 e régua prontos | Receber o bruto sanitizado e classificar | Bruto não chegou; execução de campo e qualquer decisão são do Gustavo |

**Próxima vidente e input:** somente uma, a indicar quando o bruto estiver classificado. Hoje nenhuma, pois não há resultado para encaminhar.

**O que a gente não está vendo nesse negócio?**

Palavra final: reparo.

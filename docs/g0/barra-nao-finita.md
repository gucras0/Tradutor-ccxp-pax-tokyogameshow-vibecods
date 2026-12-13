# G0 — barra de progresso não finita (candidato, NÃO PUBLICADO)

- Base: v1.1.243 (HEAD 9a0bf50). Rollback: commit a3e756df.
- Sintoma (log de campo): `Failed to set the 'value' property on 'HTMLProgressElement': The provided double value is non-finite.` → fechamento aborta antes de `renderOutputs`, PDF não aparece.
- Mudança: `progressPctSafe` (nunca lança) nas 3 escritas de `$('barra').value` + `barMax` nascendo sanitizado.
- Origem do valor não finito: NÃO DETERMINADA. Sem logger de interceptação neste patch.
- Status: G0 NÃO PASSADO. Falta rodada de campo (1 página → PDF real aberto), conferindo rodapé "vX" × linha "rodada vX".
- Antes de testar: exportar "Cópia progresso" (JSON). Nunca limpar guardado/chaves.
- Tickets: nenhum fechado. Fechar só após campo frio + OK explícito do Gustavo.

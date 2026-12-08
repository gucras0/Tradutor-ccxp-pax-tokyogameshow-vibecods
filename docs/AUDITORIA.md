# Auditoria P0–P3 (08/12/2026, labs21 — registro histórico)

> Isto é a foto da auditoria feita no `labs21`, não o estado atual. O site hoje é a versão 1.1 em desenvolvimento (build interno `labs44`); o que mudou depois está no [CHANGELOG](../CHANGELOG.md).

- **P0 (segurança/dados):** nenhum achado aberto. Chave só na aba (sem localStorage/sessionStorage), `innerHTML` zero nos motores (estatísticas migrada pra DOM), SW não intercepta API externa, experimental OFF ao abrir.
- **P1 (fluxo quebra):** corrigidos — noKey barrado no botão/teste/professora, URL local descartada (agora endpoint preservado), professora noKey ignorada no loop, barra de progresso vazia em aviso comum, revisor inventando miolo/capa sem projeto, Ollama da Sala fora da rota.
- **P2 (fio solto):** ligados — fatiamento automático da parte no `MAX_TOKENS`, rodízio pra chave de reserva (`options.alternate`) no 429, fase 6 no revisor, fontes Unicode no cache offline.
- **P3 (morto/manutenção):** exports sem uso externo são API pública do motor (postMessage/REST) ou uso interno do próprio módulo — mantidos de propósito, não é morto. Templates mortos de fatura/contrato já removidos antes. Restante conhecido: `app.js` grande (>2.000 linhas) — fatiar só com teste visual no Android, pra não quebrar a primeira página perfeita.

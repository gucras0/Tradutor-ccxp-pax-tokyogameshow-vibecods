import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const d = readFileSync(new URL('../docs/diario-de-desenvolvimento.md', import.meta.url), 'utf8');
for (const m of ['diário retroativo','desde o começo','Nemotron','Swarm','firewall','checklist completo','aulas do professor','nenhum ticket fechado nesta rodada/pela IA','qualidade.js intocado','PRÓXIMA VIDEOAULA','AUDITORIA EXTERNA v1.2.48','CAPSULA RECEBIDA','Forja do site passa a ser superfície','Entrada por entrada: a história','cada entrada, cada colagem','não lido e não recuperado','VÍDEOAULA PROVAR NO APARELHO REAL','ANÁLISE EXTERNA CONSOLIDADA SWARM','sai da residência para o Qwen revisar','REGISTRO DE DIÁRIO da análise consolidada','um motor residente por vez','17:11 — DIÁRIO análise consolidada','17:12 — DIÁRIO entrada correção NLLB repetida','repetição não é evidência nova','DUAS CENTENAS DE ASSUNTOS PARTE 1','truncamento registrado','DUAS CENTENAS PARTE 2','originais cento e dezenove a cento e trinta e cinco continuam faltando','Swarm melhor da cápsula da Forja','CÁPSULA SWARM DA FORJA REGISTRO RECEBIDO','catorze níveis é análise completa, não resumo temático','REGISTRO caminho para funcionar o site'])
  assert.ok(d.includes(m), 'diario sem marcador: '+m);
assert.ok(d.indexOf('v1.2.51') < d.indexOf('v1.2.48'), 'retroativo no topo');
console.log('diario-retroativo-1249 ok');
const f = readFileSync(new URL('../forja.html', import.meta.url), 'utf8');
assert.ok(f.includes('Diário retroativo') && f.includes('docs/diario-de-desenvolvimento.md'), 'forja sem diario');
assert.ok(f.includes('ANALISE EXTERNA COMPLETA EM CATORZE NIVEIS') && f.includes('assets/nllb-qwen-cascata.js'), 'forja sem 14 niveis completos/nomes reais');
assert.ok(d.includes('Nemotron respondeu completa os oito assuntos'), 'entrada Nemotron respondeu completa os oito assuntos');

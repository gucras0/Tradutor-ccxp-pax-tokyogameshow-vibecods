// G1 (auditoria arquitetura 7 camadas): parte conferida saía de
// savedUncertain no evento, antes de persistParts resolver. Se a
// gravação falhava/morria, a tela já tinha mostrado pronta sem
// confirmação durável. Regra: incerta só sai depois da persistência.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { settleUncertainAfterPersist } from '../assets/ocr-rota.js';

const parts = ['<!-- página 1 --> tradução um', '', '<!-- página 3 --> tradução três'];

// Persistência ainda não resolveu / falhou: nada sai de incerta.
assert.deepEqual(settleUncertainAfterPersist([1, 2, 3], parts, false), [1, 2, 3]);
// Persistiu: sai quem tem texto guardado; vazia continua incerta.
assert.deepEqual(settleUncertainAfterPersist([1, 2, 3], parts, true), [2]);
// Só marcador, sem tradução: continua incerta (não é pronta).
assert.deepEqual(settleUncertainAfterPersist([1], ['<!-- página 1 -->'], true), [1]);
// Entrada vazia/ausente não lança.
assert.deepEqual(settleUncertainAfterPersist(), []);
assert.deepEqual(settleUncertainAfterPersist([9], parts, true), [9]);

// Ordem no código real: feedEvent NÃO remove incerta no evento
// conferida/com problema; quem remove é persistParts após resolver.
const src = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
const feed = src.slice(src.indexOf("e.status === 'conferida'"), src.indexOf("e.status === 'conferida'") + 700);
assert.doesNotMatch(feed, /savedUncertain\.set\(jobId,\s*\n?\s*\(savedUncertain\.get\(jobId\) \|\| \[\]\)\.filter/);
assert.match(src, /settleUncertainAfterPersist\(savedUncertain\.get\(jobKey\)/);
assert.match(src, /savePartsOnly\(force\)\.then\(/);
console.log('ok g1-confirmacao-persistencia-11238');

// Protocolo ChatGPT: mock IA local determinístico + cenários/contagens.
// PARTE-01 -> A, PARTE-02 -> B. Só confirmado persistido sai de incerta.
const iaLocal = n => (n === 1 ? 'A' : 'B');
function cenario({ persistir }) {
  const disco = { parts: ['', ''], uncertain: [1, 2] }; // checkpoint do despacho
  const ram = { parts: [iaLocal(1), iaLocal(2)], uncertain: [1, 2] };
  return { disco, ram, persistir };
}
// 1) Sucesso: persiste, incerta zera, confirmadas = 2, redespacho = 0.
{
  const { disco, ram } = cenario({});
  disco.parts = [...ram.parts];
  ram.uncertain = settleUncertainAfterPersist(ram.uncertain, disco.parts, true);
  disco.uncertain = [...ram.uncertain];
  assert.deepEqual({ confirmadas: disco.parts.filter(Boolean).length, incertas: disco.uncertain.length, redespacho: disco.uncertain.length },
    { confirmadas: 2, incertas: 0, redespacho: 0 });
}
// 2) Falha antes/durante a persistência: incerta fica, confirmadas = 0.
{
  const { disco, ram } = cenario({});
  ram.uncertain = settleUncertainAfterPersist(ram.uncertain, ram.parts, false);
  assert.deepEqual({ confirmadas: disco.parts.filter(Boolean).length, incertas: ram.uncertain },
    { confirmadas: 0, incertas: [1, 2] });
}
// 3) Fechar entre resposta e gravação: RAM some, disco manda —
//    incertas [1,2], Retomar redespacha só elas (2), nenhuma pronta falsa.
{
  const { disco } = cenario({});
  const retomada = disco.parts.map((t, i) => t ? 0 : i + 1).filter(Boolean);
  assert.deepEqual({ prontasNoDisco: disco.parts.filter(Boolean).length, incertas: disco.uncertain, redespacho: retomada },
    { prontasNoDisco: 0, incertas: [1, 2], redespacho: [1, 2] });
}
// 4) Fechar depois da persistência: disco tem A/B, incerta vazia,
//    Retomar redespacha 0 (confirmada não regasta).
{
  const disco = { parts: [iaLocal(1), iaLocal(2)], uncertain: [] };
  const retomada = disco.parts.map((t, i) => t ? 0 : i + 1).filter(Boolean);
  assert.deepEqual({ prontasNoDisco: disco.parts.filter(Boolean).length, incertas: disco.uncertain.length, redespacho: retomada.length },
    { prontasNoDisco: 2, incertas: 0, redespacho: 0 });
}
console.log('ok g1 cenários contagens: sucesso 2/0/0, falha 0/[1,2], fechar-antes redespacho [1,2], fechar-depois redespacho 0');

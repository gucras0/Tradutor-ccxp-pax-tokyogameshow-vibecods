#!/usr/bin/env node
// 1.1.135: gera assets/data/iso639-3-mundo.tsv (~7.000 línguas) a
// partir de tabela oficial LOCAL, sem rede e sem inventar código:
//   node tools/atualizar-iso639-3.mjs caminho/iso-639-3.tab
// Aceita a tabela UTF-8 oficial da SIL ISO 639-3 (iso639-3.sil.org,
// colunas Id, Part2B, Part2T, Part1, Scope, Language_Type, Ref_Name,
// Comment; uso pelos Termos de Uso oficiais da SIL) ou o
// languoid.csv do Glottolog (Max Planck Institute, CC BY 4.0,
// compatível com AGPL-3.0 com atribuição). O TSV gerado é dado
// preguiçoso (fora da abertura KISS), teto de 512 KB no Android.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const inputPath = process.argv[2];
if (!inputPath) {
  console.error('Uso: node tools/atualizar-iso639-3.mjs <iso-639-3.tab|glottolog.csv>');
  process.exit(1);
}

const ptNames = typeof Intl !== 'undefined' && Intl.DisplayNames
  ? new Intl.DisplayNames(['pt-BR'], { type: 'language' }) : null;
const safePtName = (code, fallback) => {
  if (!ptNames) return fallback;
  try {
    const label = ptNames.of(code);
    return label && label.toLowerCase() !== code.toLowerCase() ? label : fallback;
  } catch { return fallback; }
};

const raw = readFileSync(resolve(inputPath), 'utf8').replace(/^\uFEFF/, '');
const lines = raw.split(/\r?\n/).filter(Boolean);
const header = lines.shift();
const isTab = header.includes('\t');
const cols = header.split(isTab ? '\t' : ',').map(s => s.replace(/^"|"$/g, '').trim());
const idx = name => cols.findIndex(c => c.toLowerCase() === name.toLowerCase());

const rows = [];
const seen = new Set();

if (isTab && idx('Id') >= 0 && idx('Ref_Name') >= 0) {
  const iId = idx('Id'), iP1 = idx('Part1'), iScope = idx('Scope'),
    iType = idx('Language_Type'), iName = idx('Ref_Name');
  for (const line of lines) {
    const f = line.split('\t');
    const id = (f[iId] || '').trim().toLowerCase();
    const scope = (f[iScope] || '').trim();
    const ltype = (f[iType] || '').trim();
    const refName = (f[iName] || '').trim();
    const part1 = (f[iP1] || '').trim().toLowerCase();
    if (!/^[a-z]{3}$/.test(id) || !refName || seen.has(id)) continue;
    if (!['I', 'M'].includes(scope) || !['L', 'H', 'A', 'C'].includes(ltype)) continue;
    seen.add(id);
    rows.push(`${id}\t${safePtName(part1 || id, refName)}\t${refName}\t${scope}\t${ltype}`);
  }
} else if (idx('iso639P3code') >= 0 && idx('name') >= 0) {
  const iIso = idx('iso639P3code'), iName = idx('name'), iLevel = idx('level');
  for (const line of lines) {
    const f = line.split(',').map(s => s.replace(/^"|"$/g, '').trim());
    const id = (f[iIso] || '').toLowerCase();
    const lvl = (f[iLevel] || '').toLowerCase();
    const refName = f[iName] || '';
    if (!/^[a-z]{3}$/.test(id) || !refName || seen.has(id)) continue;
    if (lvl && lvl !== 'language') continue;
    seen.add(id);
    rows.push(`${id}\t${safePtName(id, refName)}\t${refName}\tI\tL`);
  }
} else {
  console.error('Cabeçalho não reconhecido. Esperado SIL iso-639-3.tab ou Glottolog languoid.csv.');
  process.exit(2);
}

rows.sort((a, b) => a.localeCompare(b));
const tsv = '# code\tptName\tenName\tscope\tltype\n' + rows.join('\n') + '\n';
const bytes = Buffer.byteLength(tsv, 'utf8');
if (bytes > 512 * 1024)
  console.error(`Aviso: TSV com ${bytes} bytes passa do teto Android de 512 KB — o teste REQUIRE_7000 vai barrar.`);
const outData = resolve(__dirname, '../assets/data/iso639-3-mundo.tsv');
const outMeta = resolve(__dirname, '../assets/data/iso639-3-mundo.meta.json');
mkdirSync(dirname(outData), { recursive: true });
writeFileSync(outData, tsv, 'utf8');
writeFileSync(outMeta, JSON.stringify({
  generatedAt: new Date().toISOString().slice(0, 10),
  sourceFormat: isTab ? 'SIL ISO 639-3 (.tab)' : 'Glottolog (.csv, CC BY 4.0)',
  license: isTab ? 'SIL ISO 639-3 Terms of Use (tabela de dados, AGPL-3.0)' : 'CC BY 4.0 (compatível com AGPL-3.0, com atribuição)',
  count: rows.length,
  bytes,
  maxAndroidBytes: 512 * 1024
}, null, 2) + '\n', 'utf8');

console.log(`Gerado ${outData}: ${rows.length} línguas (${bytes} bytes).`);

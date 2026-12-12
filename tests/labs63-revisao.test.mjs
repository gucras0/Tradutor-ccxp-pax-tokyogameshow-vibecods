import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { oracleEndpoint, stripProviderHint, detectProvider } from '../assets/providers.js';
import { exportEpub, exportMobi } from '../assets/exportar.js';
import { glossaryFromTraining } from '../assets/basico.js';

const basico = readFileSync(new URL('../assets/basico.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

test('providers: região OCI fora da lista fixa e dígitos na região', () => {
  assert.match(oracleEndpoint('sa-saopaulo-1'), /sa-saopaulo-1/);
  assert.match(oracleEndpoint('lixo'), /us-chicago-1/);
  assert.match(stripProviderHint('oracle:sa-saopaulo-1:sk-x').endpoint, /sa-saopaulo-1/);
  assert.match(stripProviderHint('bedrock:eu-west-10:chave').endpoint, /eu-west-10/);
  assert.match(stripProviderHint('vertex:meu-projeto/europe-west10:token').endpoint, /europe-west10/);
  assert.equal(detectProvider('HTTP://localhost:11434'), 'ollama');
  // gateway continua existindo (a versão da IA apagava)
  assert.equal(stripProviderHint('gateway:https://exemplo.com/v1|chave').provider, 'custom');
});

test('sw: fecho estático do boot no install; extra dinâmico fora (1.1.224)', () => {
  const core = sw.slice(sw.indexOf('const CORE_ESSENTIAL'), sw.indexOf('const CORE ='));
  const modules = sw.slice(sw.indexOf('const MODULES'), sw.indexOf('const LANGUAGES'));
  // 1.1.224: zip/exportar/etc são import estático de api.js — fora
  // do install, o boot offline quebrava. Só dinâmico fica fora.
  for (const m of ['zip', 'exportar', 'audiolivro', 'concordancia', 'srd', 'qualidade'])
    assert.ok(core.includes(`assets/${m}.js`), m + ' no fecho do boot');
  assert.ok(!core.includes('assets/interop.js'), 'interop fora do install');
  assert.ok(modules.includes(`'interop'`), 'interop no completo');
  assert.doesNotMatch(sw, /dicionario-/); // caminho inexistente da versão da IA
});

test('basico: retomada texto, chave no 2º campo, keyPool definido', () => {
  assert.match(basico, /savedParts\.get\(jobKey\)/);
  assert.match(basico, /currentProject = project; currentJobKey = jobKey;/);
  assert.match(basico, /keys\[0\]\?\.raw \|\| \$\('chave'\)\.value/);
  assert.match(basico, /alternates, keyPool, concurrency, aimdStart, model, projectId \} = keyOptions\(keys\)/);
  assert.match(basico, /extractBookOnce/);
  assert.match(basico, /renderOutputs\(loadedApi, error\.outs/);
});

test('carga TMX/TBX direto vira glossário', async () => {
  const tbx = { name: 'g.tbx', text: async () => '<martif><text><body><termEntry><langSet><tig><term>Fireball</term></tig></langSet><langSet><tig><term>Bola de Fogo</term></tig></langSet></termEntry></body></text></martif>' };
  assert.deepEqual((await glossaryFromTraining({}, tbx))[0].translation, 'Bola de Fogo');
  const tmx = { name: 'm.tmx', text: async () => '<tmx><body><tu><tuv><seg>Armor Class</seg></tuv><tuv><seg>Classe de Armadura</seg></tuv></tu></body></tmx>' };
  assert.equal((await glossaryFromTraining({}, tmx))[0].original, 'Armor Class');
});

test('epub: capa não duplica, label vazio ganha Página N', () => {
  const doc = { title: 'Livro', pages: [{ number: 1, images: [{ bytes: new Uint8Array([1, 2, 3]), format: 'png' }],
    blocks: [{ type: 'heading', text: '  ' }, { type: 'paragraph', text: 'Oi' }] }] };
  const zip = Buffer.from(exportEpub(doc)).toString('utf8');
  assert.equal((zip.match(/arte-1\.png/g) || []).length >= 2, true); // arquivo + capa
  assert.doesNotMatch(zip, /<li><a href="pagina-001\.xhtml#cap-1-1"><\/a><\/li>/);
  assert.match(zip, /Página 1/);
});

test('mobi: título só hebraico ganha nome PalmDB', () => {
  const doc = { title: 'ספר', pages: [{ blocks: [{ type: 'paragraph', text: 'שלום' }] }] };
  const mobi = exportMobi(doc);
  assert.equal(Buffer.from(mobi.subarray(0, 15)).toString(), 'Livro traduzido');
});

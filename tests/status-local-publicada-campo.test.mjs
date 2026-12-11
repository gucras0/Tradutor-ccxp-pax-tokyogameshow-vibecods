import {test} from 'node:test'; import assert from 'node:assert/strict'; import {readFileSync} from 'node:fs'; import {createHash} from 'node:crypto';
const st=readFileSync(new URL('../campo/STATUS.md',import.meta.url),'utf8');
const basico=readFileSync(new URL('../assets/basico.js',import.meta.url));
const versao=/APP_VERSION = '([^']+)'/.exec(basico.toString('utf8'))[1];
const hash=createHash('sha256').update(basico).digest('hex');
test('STATUS tem local publicada campo dos dois',()=>{for(const t of ['Local','Publicada','Campo','Sala de Agentes','Tradutor','não lida por fetch','moto g15 pendente'])assert.ok(st.includes(t),t);});
test('STATUS local bate com constante e hash reais',()=>{assert.ok(st.includes('`'+versao+'`'),versao);assert.ok(st.includes(hash),hash);});
test('campo vazio nao vira estavel',()=>{assert.ok(st.includes('Campo vazio = "sem campo", nunca "estável"'));});

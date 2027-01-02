// Duvida 19 externa (02/01/2027): stripSecretsDeep so removia nome
// exato; geminiKey/openai_token/x-api-key e segredo em string vazavam.
// Canario sintetico, sem chave real, sem conteudo, sem nome completo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { stripSecretsDeep } from '../assets/saidas.js';

const CAN = 'CANARY_SECRET_DO_NOT_LEAK_998877';

test('canario nao sai em campo composto nem em string', () => {
  const saida = JSON.stringify(stripSecretsDeep({
    geminiKey: CAN, openai_token: CAN, 'x-api-key': CAN,
    clientSecret: CAN, senhaUsuario: CAN,
    url: 'https://exemplo.test/v1?api_key=' + CAN + '&lang=pt',
    header: 'Authorization: Bearer ' + CAN + 'extra123456',
    aninhado: { lista: [{ nvidiaKey: CAN, ok: 1 }] },
  }));
  assert.equal(saida.includes(CAN), false);
});

test('campo legitimo fica: contador e etapa nao somem', () => {
  const o = stripSecretsDeep({ tokenCount: 42, tokensUsed: 7, stageKey: 'ocr', pagina: 43 });
  assert.deepEqual(o, { tokenCount: 42, tokensUsed: 7, stageKey: 'ocr', pagina: 43 });
});

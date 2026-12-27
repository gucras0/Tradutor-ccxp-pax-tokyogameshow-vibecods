// SPDX-License-Identifier: AGPL-3.0-only
// Rota declarada por lingua: ambicao preservada, cobertura real.
// Nenhuma lingua sai do catalogo p/ facilitar CI; sem codigo NLLB
// a rota e IA geral/Qwen nomeada e o estado e nao-provado.
import { nllbCode } from './local-ia.js?v=1.2.109';
export const LINGUAS_TELA = ['português brasileiro','guarani','inglês','espanhol','japonês','hebraico','alemão','francês','italiano','russo','chinês','coreano','árabe','tupi'];
const RTL = new Set(['hebraico','árabe','urdu','pashto','sindi','sindhi','saraiki','balúchi','balochi','dari','persa','hebrew','arabic']);
export function rotaLingua(nome = '') {
  const idioma = String(nome || '').trim();
  const codigoNllb = nllbCode(idioma);
  return { idioma, codigoNllb,
    motorPrimario: 'google-ia-geral',
    motorSecundario: codigoNllb ? 'nllb-rascunho+qwen-revisao' : 'qwen-local',
    fallback: 'qwen-residente-sem-download-oculto',
    rtl: RTL.has(idioma.toLowerCase()),
    ocr: 'visao-ou-ocr-local-nomeado',
    estado: codigoNllb ? 'parcial' : 'nao-provado' };
}
export function coberturaCatalogo(lista = []) {
  let comNllb = 0;
  for (const l of lista) if (nllbCode(l.ptName || l.name || l.code)) comNllb++;
  return { total: lista.length, comNllb, semNllb: lista.length - comNllb,
    nota: 'sem NLLB nao sai do catalogo: rota IA geral/Qwen, estado nao-provado' };
}

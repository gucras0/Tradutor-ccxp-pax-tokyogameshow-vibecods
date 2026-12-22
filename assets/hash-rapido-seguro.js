// Hash rapido E seguro do modelo (v453, Gustavo 21/12 20:48:
// "demorando muito para verificar o hash" + correcao: sem
// negligenciar seguranca, nada de reutilizar cego).
// Causa da demora: SHA-256 em JS puro (sha256-incremental) sobre
// 1,35 GB no aparelho fraco, e marcador nome/bytes/data pulando
// a conferencia (cego: arquivo trocado com mesmo tamanho/data
// passava). Jeito rapido seguro:
// 1) Primeira vez (sem manifesto): confere o SHA-256 pinado do
//    arquivo INTEIRO em fluxo (JS, memoria fixa) e, na mesma
//    passada, monta manifesto de pedacos de 8 MiB com SHA-256
//    NATIVO do navegador (crypto.subtle, acelerado). Manifesto
//    so nasce de arquivo que bateu no pino.
// 2) Depois: confere TODOS os pedacos com o SHA nativo — le e
//    confere todos os bytes, qualquer pedaco trocado/corrompido
//    diverge e o modelo NAO executa. Rapido porque nativo, nao
//    porque pulou. Progresso visivel a cada pedaco.
// Limite honesto: manifesto mora ao lado do modelo no OPFS da
// propria origem; ele prova integridade contra corrupcao, troca
// e download parcial. Quem ja executa JS na origem pode trocar
// arquivo e manifesto juntos — isso e comprometimento da
// origem, nao algo que hash local resolva. Nao fingir alem.
import { Sha256Incremental } from './sha256-incremental.js';
export const PEDACO_HASH_BYTES = 8 * 1024 * 1024;
const HEX64 = /^[0-9a-f]{64}$/;
function subtlePadrao(subtle) {
  const s = subtle || globalThis.crypto?.subtle;
  if (!s?.digest) throw new Error('navegador sem crypto.subtle — hash nativo indisponivel, nao executa sem conferir');
  return s;
}
const hex = buf => [...new Uint8Array(buf)]
  .map(b => b.toString(16).padStart(2, '0')).join('');
export async function sha256Nativo(bytes, subtle = null) {
  return hex(await subtlePadrao(subtle).digest('SHA-256', bytes));
}
export function numeroPedacos(totalBytes, pedacoBytes = PEDACO_HASH_BYTES) {
  return Math.ceil(totalBytes / pedacoBytes);
}
export async function raizManifesto(hashes, subtle = null) {
  return sha256Nativo(new TextEncoder().encode(hashes.join('\n')), subtle);
}
// Manifesto estruturalmente valido para estes pinos? Qualquer
// desvio = invalido = conferencia inteira contra o pino.
export function manifestoValido(manifesto, pinos) {
  if (!manifesto || manifesto.pedacoBytes !== PEDACO_HASH_BYTES)
    return false;
  if (manifesto.totalBytes !== pinos?.q4Bytes) return false;
  if (!Array.isArray(manifesto.hashes)) return false;
  if (manifesto.hashes.length !== numeroPedacos(pinos.q4Bytes))
    return false;
  if (!manifesto.hashes.every(h => HEX64.test(h))) return false;
  return HEX64.test(manifesto.raiz || '');
}
async function pedacoArquivo(arquivo, inicio, fim) {
  return new Uint8Array(await arquivo.slice(inicio, fim).arrayBuffer());
}
// Passada unica: SHA pinado inteiro (JS fluxo) + manifesto
// nativo. Devolve { hash, manifesto } — quem chama compara o
// hash com o pino e so grava o manifesto se bater.
export async function conferirPinadoEMontarManifesto(arquivo,
  { onProgresso = null, subtle = null } = {}) {
  const s = subtlePadrao(subtle);
  const inteiro = new Sha256Incremental();
  const hashes = []; let lidos = 0;
  for (let ini = 0; ini < arquivo.size; ini += PEDACO_HASH_BYTES) {
    const pedaco = await pedacoArquivo(arquivo, ini,
      Math.min(arquivo.size, ini + PEDACO_HASH_BYTES));
    inteiro.update(pedaco);
    hashes.push(await sha256Nativo(pedaco, s));
    lidos += pedaco.byteLength;
    onProgresso?.(lidos, arquivo.size);
  }
  return { hash: inteiro.hex(),
    manifesto: { pedacoBytes: PEDACO_HASH_BYTES,
      totalBytes: arquivo.size, hashes,
      raiz: await raizManifesto(hashes, s) } };
}
// Conferencia rapida de TODOS os bytes contra o manifesto.
// Divergiu um pedaco: para na hora, nomeia o pedaco, nao executa.
export async function conferirManifestoPedacos(arquivo, manifesto,
  { onProgresso = null, subtle = null } = {}) {
  const s = subtlePadrao(subtle);
  if (arquivo.size !== manifesto.totalBytes)
    return { ok: false, motivo: 'bytes-divergem',
      texto: 'bytes ' + arquivo.size + ' de ' + manifesto.totalBytes };
  if (await raizManifesto(manifesto.hashes, s) !== manifesto.raiz)
    return { ok: false, motivo: 'manifesto-raiz-divergiu',
      texto: 'raiz do manifesto divergiu — manifesto nao confiavel' };
  let lidos = 0;
  for (let i = 0; i < manifesto.hashes.length; i++) {
    const ini = i * manifesto.pedacoBytes;
    const pedaco = await pedacoArquivo(arquivo, ini,
      Math.min(arquivo.size, ini + manifesto.pedacoBytes));
    if (await sha256Nativo(pedaco, s) !== manifesto.hashes[i])
      return { ok: false, motivo: 'pedaco-divergiu', pedaco: i,
        texto: 'pedaco ' + (i + 1) + ' de ' + manifesto.hashes.length +
          ' divergiu do manifesto conferido' };
    lidos += pedaco.byteLength;
    onProgresso?.(lidos, arquivo.size);
  }
  return { ok: true, pedacos: manifesto.hashes.length, lidos };
}
// Texto de progresso visivel: % + MB + timer, sem fingir.
export function textoProgressoHash({ lidos = 0, total = 0,
  decorridoMs = 0, fase = 'conferindo-hash' } = {}) {
  const pct = total > 0 ? Math.min(100, Math.floor(lidos / total * 100)) : 0;
  const mb = n => (n / 1048576).toFixed(0);
  const seg = Math.floor(decorridoMs / 1000);
  const timer = Math.floor(seg / 60) + 'min' +
    String(seg % 60).padStart(2, '0') + 's';
  const rotulo = fase === 'conferindo-pedacos'
    ? 'conferindo todos os pedacos (SHA nativo rapido)'
    : 'conferindo SHA-256 pinado inteiro (primeira vez)';
  return 'Tencent Hy-MT3 ' + rotulo + ' ' + pct + '% · ' +
    mb(lidos) + ' de ' + mb(total) + ' MB · timer ' + timer +
    ' · Worker separado, pagina livre · Parar visivel';
}

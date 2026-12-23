// Esteganografia LSB PNG (1.2.1): proveniencia invisivel no bit
// menos significativo dos canais RGB. So versao/pagina/hash curto,
// nunca nome completo, chave ou obra. JPG destroi a marca (perda),
// por isso opcao so no PNG. Opcao da pessoa, nunca escondida dela.
const MAGIC = 'TRD1';
export function embutirProveniencia(rgba, mensagem) {
  const bytes = new TextEncoder().encode(MAGIC + String(mensagem));
  const bits = [];
  for (const b of [bytes.length >> 8, bytes.length & 255, ...bytes])
    for (let i = 7; i >= 0; i--) bits.push((b >> i) & 1);
  let k = 0;
  for (let i = 0; i < rgba.length && k < bits.length; i++) {
    if (i % 4 === 3) continue;
    rgba[i] = (rgba[i] & 0xfe) | bits[k++];
  }
  if (k < bits.length) throw new Error('ESTEGANOGRAFIA_SEM_ESPACO: imagem pequena demais');
  return rgba;
}
export function extrairProveniencia(rgba) {
  const bits = [];
  for (let i = 0; i < rgba.length; i++) { if (i % 4 === 3) continue; bits.push(rgba[i] & 1); }
  const byteAt = (o) => bits.slice(o, o + 8).reduce((a, b) => (a << 1) | b, 0);
  if (bits.length < 16) return null;
  const len = (byteAt(0) << 8) | byteAt(8);
  if (!len || 16 + len * 8 > bits.length) return null;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = byteAt(16 + i * 8);
  const texto = new TextDecoder().decode(bytes);
  return texto.startsWith(MAGIC) ? texto.slice(MAGIC.length) : null;
}

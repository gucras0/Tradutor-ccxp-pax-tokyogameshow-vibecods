// SHA-256 incremental em fluxo (v425 campo: Hy-MT3 tela branca
// nos 100% — conferir hash com arrayBuffer() inteiro de 1,35 GB
// estourava a memoria da aba no Moto G15). Implementacao propria
// do algoritmo publico FIPS 180-4, pedaco a pedaco, memoria fixa.
const K = new Uint32Array([
  0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
  0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
  0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
  0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
  0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
  0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
  0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
  0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
const rotr = (x, n) => (x >>> n) | (x << (32 - n));
export class Sha256Incremental {
  constructor() {
    this.h = new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,
      0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
    this.buf = new Uint8Array(64); this.bufLen = 0; this.total = 0;
    this.w = new Uint32Array(64);
  }
  bloco(b, off) {
    const w = this.w;
    for (let i = 0; i < 16; i++)
      w[i] = (b[off + i * 4] << 24) | (b[off + i * 4 + 1] << 16) |
             (b[off + i * 4 + 2] << 8) | b[off + i * 4 + 3];
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, bb, c, d, e, f, g, hh] = this.h;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + K[i] + w[i]) | 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & bb) ^ (a & c) ^ (bb & c);
      const t2 = (S0 + maj) | 0;
      hh = g; g = f; f = e; e = (d + t1) | 0;
      d = c; c = bb; bb = a; a = (t1 + t2) | 0;
    }
    this.h[0] = (this.h[0] + a) | 0; this.h[1] = (this.h[1] + bb) | 0;
    this.h[2] = (this.h[2] + c) | 0; this.h[3] = (this.h[3] + d) | 0;
    this.h[4] = (this.h[4] + e) | 0; this.h[5] = (this.h[5] + f) | 0;
    this.h[6] = (this.h[6] + g) | 0; this.h[7] = (this.h[7] + hh) | 0;
  }
  update(chunk) {
    const b = chunk instanceof Uint8Array ? chunk : new Uint8Array(chunk);
    this.total += b.length;
    let off = 0;
    if (this.bufLen) {
      const take = Math.min(64 - this.bufLen, b.length);
      this.buf.set(b.subarray(0, take), this.bufLen);
      this.bufLen += take; off = take;
      if (this.bufLen === 64) { this.bloco(this.buf, 0); this.bufLen = 0; }
    }
    while (off + 64 <= b.length) { this.bloco(b, off); off += 64; }
    if (off < b.length) {
      this.buf.set(b.subarray(off), 0); this.bufLen = b.length - off;
    }
    return this;
  }
  hex() {
    const bitsHi = Math.floor(this.total / 0x20000000);
    const bitsLo = (this.total << 3) >>> 0;
    const pad = new Uint8Array(72);
    pad[0] = 0x80;
    const padLen = ((56 - (this.total % 64)) + 64) % 64 || 64;
    const tail = new Uint8Array(padLen + 8);
    tail.set(pad.subarray(0, padLen), 0);
    const dv = new DataView(tail.buffer);
    dv.setUint32(padLen, bitsHi >>> 0); dv.setUint32(padLen + 4, bitsLo);
    // update sem contar no total: reaproveita buffer interno
    const totalAntes = this.total;
    this.update(tail); this.total = totalAntes;
    return [...this.h].map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }
}
// Hash de arquivo/Blob em fluxo, sem carregar inteiro na memoria.
export async function sha256ArquivoEmFluxo(arquivo, { onProgresso = null } = {}) {
  const h = new Sha256Incremental();
  if (arquivo?.stream) {
    const reader = arquivo.stream().getReader(); let lidos = 0;
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      h.update(value); lidos += value.byteLength;
      onProgresso?.(lidos);
    }
  } else if (arquivo?.arrayBuffer) {
    h.update(new Uint8Array(await arquivo.arrayBuffer()));
  } else throw new Error('arquivo sem stream para conferir SHA-256');
  return h.hex();
}

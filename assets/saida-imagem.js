// Saida PNG/JPG traduzidos alta qualidade pagina por pagina (1.2.1).
// Plano puro: nome pagina-NNN, mime e qualidade por pagina, uma de
// cada vez com respiro (blocos-pequenos). PNG sem perda; JPG 0.95.
// Botao na interface usa este plano sobre as paginas traduzidas.
export function planoSaidaImagem(totalPaginas, { formato = 'png' } = {}) {
  const f = String(formato).toLowerCase();
  if (!['png', 'jpg', 'jpeg'].includes(f))
    throw new Error('SAIDA_IMAGEM_FORMATO_INVALIDO: use png ou jpg');
  const ext = f === 'png' ? 'png' : 'jpg';
  const mime = f === 'png' ? 'image/png' : 'image/jpeg';
  const qualidade = f === 'png' ? 1 : 0.95;
  const n = Math.max(0, Math.floor(Number(totalPaginas) || 0));
  return Array.from({ length: n }, (_, i) => ({
    pagina: i + 1, nome: `pagina-${String(i + 1).padStart(3, '0')}.${ext}`, mime, qualidade,
  }));
}

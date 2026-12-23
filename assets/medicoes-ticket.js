// Medicoes no ticket/log (Gustavo 23/12/2026): muito feedback alem
// do heatmap. So numero medido ou estado nomeado — nunca inventa,
// nunca '?' como valor. Heap JS nao e RAM do aparelho; calor sem
// PressureObserver e calor-nao-medido, temperatura nao se finge.
const num = v => { if (v === null || v === undefined || v === '') return null; const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : null; };
const ms = v => { const n = num(v); return n === null ? 'nao-medido' : Math.round(n); };
export function coletarMedicoes({ nav = globalThis.navigator,
  perf = globalThis.performance, tempos = {}, pressao = null } = {}) {
  const ram = num(nav?.deviceMemory);
  const mem = perf?.memory || {};
  const heap = num(mem.usedJSHeapSize);
  const calor = ['nominal','fair','serious','critical'].includes(pressao)
    ? 'pressao-' + pressao : 'calor-nao-medido';
  return Object.freeze({
    ramGB: ram === null ? 'nao-medido' : ram,
    nucleos: num(nav?.hardwareConcurrency) ?? 'nao-medido',
    heapUsadoMB: heap === null ? 'nao-medido' : Math.round(heap / 1048576),
    heapTotalMB: num(mem.totalJSHeapSize) === null ? 'nao-medido'
      : Math.round(num(mem.totalJSHeapSize) / 1048576),
    heapLimiteMB: num(mem.jsHeapSizeLimit) === null ? 'nao-medido'
      : Math.round(num(mem.jsHeapSizeLimit) / 1048576),
    paginaMs: ms(tempos.paginaMs), ocrMs: ms(tempos.ocrMs),
    motorMs: ms(tempos.motorMs), desenhoMs: ms(tempos.desenhoMs),
    calor, temperatura: 'nao-medida',
  });
}
const fmt = (v, un) => v === 'nao-medido' ? 'NÃO MEDIDO' : v + ' ' + un;
export function medicoesTexto(m = {}) {
  return '- Medições (feedback além do heatmap): RAM do aparelho '
    + fmt(m.ramGB, 'GB') + ' · núcleos ' + fmt(m.nucleos, '')
    + ' · heap JS usado ' + fmt(m.heapUsadoMB, 'MB')
    + ' de ' + fmt(m.heapTotalMB, 'MB')
    + ' (limite ' + fmt(m.heapLimiteMB, 'MB') + '; heap não é RAM)'
    + ' · tempo página ' + fmt(m.paginaMs, 'ms')
    + ' · OCR ' + fmt(m.ocrMs, 'ms')
    + ' · motor ' + fmt(m.motorMs, 'ms')
    + ' · desenho ' + fmt(m.desenhoMs, 'ms')
    + ' · calor ' + (m.calor || 'calor-nao-medido')
    + ' · temperatura NÃO MEDIDA (navegador não lê)';
}
export function medicoesLinha(m = {}) {
  const v = x => x === undefined ? 'nao-medido' : x;
  return '|medicoes=ramGB:' + v(m.ramGB) + ',heapMB:' + v(m.heapUsadoMB)
    + ',heapTotalMB:' + v(m.heapTotalMB) + ',paginaMs:' + v(m.paginaMs)
    + ',ocrMs:' + v(m.ocrMs) + ',motorMs:' + v(m.motorMs)
    + ',desenhoMs:' + v(m.desenhoMs) + ',calor:' + (m.calor || 'calor-nao-medido');
}

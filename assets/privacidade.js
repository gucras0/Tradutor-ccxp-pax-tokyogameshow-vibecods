// Privacidade (LGPD) sem juridiquês: a pessoa manda nos dados dela.
// Estatística é contador agregado e anônimo — e mesmo assim dá para
// desligar. Biblioteca, memória, retomada e grafo moram só neste
// aparelho; guardar sozinho pode ser desligado, exportar e apagar
// tudo é um clique. Nada aqui substitui o jurídico: é o mapa honesto
// do que o programa faz, em docs/privacidade-lgpd.md.
export const PRIVACY_KEYS = {
  statsOff: 'tradutor-sem-estatisticas',
  autoSaveOff: 'tradutor-sem-guardar-sozinho'
};
const read = (storage, key) => { try { return storage?.getItem(key) === '1'; } catch { return false; } };
const write = (storage, key, on) => { try { on ? storage?.setItem(key, '1') : storage?.removeItem(key); } catch {} };
export const statsOptedOut = storage => read(storage, PRIVACY_KEYS.statsOff);
export const setStatsOptOut = (storage, off) => write(storage, PRIVACY_KEYS.statsOff, !!off);
export const autoSaveOff = storage => read(storage, PRIVACY_KEYS.autoSaveOff);
export const setAutoSaveOff = (storage, off) => write(storage, PRIVACY_KEYS.autoSaveOff, !!off);
// Quem já pediu privacidade ao navegador (GPC/DNT) não precisa pedir de novo.
export function shouldSendStats({ storage, nav } = {}) {
  if (statsOptedOut(storage)) return false;
  if (nav?.globalPrivacyControl) return false;
  if (nav?.doNotTrack === '1' || nav?.doNotTrack === 'yes') return false;
  return true;
}
// Retenção dos contadores por dia: 400 dias bastam para a comunidade
// ver o ano andar; o resto dos contadores é total agregado, sem pessoa.
export function pruneCounters(counters = {}, date = new Date(), keepDays = 400) {
  const limite = new Date(date); limite.setUTCDate(limite.getUTCDate() - keepDays);
  const corte = limite.toISOString().slice(0, 10);
  let removidos = 0;
  for (const key of Object.keys(counters)) {
    const m = key.match(/^dia:(\d{4}-\d{2}-\d{2}):/);
    if (m && m[1] < corte) { delete counters[key]; removidos++; }
  }
  return removidos;
}

// Plugin de teste da musica: testa sozinha, sem segundo player.
// Nao religa musica desligada pela pessoa, nao limpa nada, nao
// baixa modelo. Player tocando mudo antes do toque prova o player,
// nao prova som audivel no aparelho nem campo frio no Moto G15.
export function avaliarMusicaSnapshot(s = {}) {
  const checks = {
    ligada: s.enabled === true,
    carregada: s.loaded === true,
    pronta: s.ready === true,
    tocando: s.playing === true,
    watchdog: s.watchdogAtivo === true,
    somConfirmado: s.soundOn === true && s.muted === false,
  };
  const falhas = [];
  let estado = 'nao-tocando', ok = false;
  if (!checks.ligada) estado = 'desligada-pela-pessoa';
  else if (checks.tocando && checks.somConfirmado) { estado = 'tocando-com-som-confirmado'; ok = true; }
  else if (checks.tocando && !s.interacted) { estado = 'tocando-mudo-antes-do-toque'; ok = true; }
  else if (checks.tocando) { estado = 'tocando-sem-som-confirmado'; falhas.push('som-nao-confirmado-apos-toque'); }
  else falhas.push('player-nao-tocou-no-tempo-do-teste');
  if (checks.ligada && !checks.watchdog && checks.carregada) falhas.push('watchdog-inativo-com-musica-ligada');
  return { ok: ok && falhas.length === 0, estado, checks, falhas,
    snapshot: { ...s },
    naoProvado: ['som-audivel-no-aparelho', 'campo-frio-moto-g15', 'calor-memoria'] };
}

export async function testarMusicaSozinha(music, { tentativas = 20, esperaMs = 500,
  sleep = ms => new Promise(r => setTimeout(r, ms)) } = {}) {
  if (!music || typeof music.status !== 'function')
    return { ...avaliarMusicaSnapshot({}), ok: false, estado: 'sem-status-medido',
      falhas: ['musica-sem-status-medido'], tentativasUsadas: 0 };
  let ultimo = null;
  for (let i = 1; i <= Math.max(1, tentativas); i++) {
    const s = music.status();
    if (s.enabled && !s.loaded && typeof music.load === 'function') music.load();
    ultimo = avaliarMusicaSnapshot(s);
    if (ultimo.estado === 'desligada-pela-pessoa' || ultimo.ok)
      return { ...ultimo, tentativasUsadas: i };
    if (i < tentativas && esperaMs > 0) await sleep(esperaMs);
  }
  return { ...ultimo, tentativasUsadas: Math.max(1, tentativas) };
}

export const pluginTesteMusica = {
  id: 'musica-teste-sozinha',
  nome: 'Plugin de teste da musica',
  testar: testarMusicaSozinha,
  avaliar: avaliarMusicaSnapshot,
};

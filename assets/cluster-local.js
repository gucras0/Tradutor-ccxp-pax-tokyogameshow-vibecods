// SPDX-License-Identifier: AGPL-3.0-only
// Cluster local em paralelo no Moto G15 (Gustavo 22/12 23:53:
// "e local, cluster em paralelo local sim no Moto G15, a gente
// veio aqui pra desenvolver, isso nao e brincadeira").
// Nos nomeados no mesmo aparelho: estagios leves (metadados da
// proxima pagina, menu inteiro, musica) rodam em paralelo com o
// estagio pesado; UM estagio pesado por vez (WIP=1) e SmolLM2 e
// Tencent Hy-MT3 NUNCA residentes juntos — trocar de motor
// descarrega o anterior e aguarda antes de carregar o proximo.
// Parar cancela e descarrega aguardado, sem liberar a vaga antes.
// Sem rede aqui: NVIDIA/Nemotron e auditora externa de matematica
// por capsula, sem chave exposta e sem obra restrita; nenhum
// acesso a computador externo e fingido neste modulo.
// Campo/calor/memoria no G15 seguem NAO PROVADOS sem campo frio.
export const NOS_CLUSTER_LOCAL = Object.freeze([
  { id: 'visao', classe: 'pesado', papel: 'visao da IA da pessoa le baloes' },
  { id: 'ocr', classe: 'pesado', papel: 'OCR local reserva em Worker' },
  { id: 'motor-smollm2', classe: 'pesado', papel: 'SmolLM2 leve/reserva' },
  { id: 'motor-hy-mt3', classe: 'pesado', papel: 'Tencent Hy-MT3 especialista' },
  { id: 'desenho', classe: 'pesado', papel: 'desenho/QC da pagina' },
  { id: 'checkpoint', classe: 'leve', papel: 'checkpoint por balao/pagina aguardado' },
  { id: 'metadados', classe: 'leve', papel: 'metadados da proxima pagina' },
  { id: 'menu', classe: 'leve', papel: 'menu inteiro ate os ultimos itens' },
  { id: 'musica', classe: 'leve', papel: 'musica sempre funcionando' },
]);
const CLASSE = new Map(NOS_CLUSTER_LOCAL.map(n => [n.id, n.classe]));
const MOTORES = new Set(['motor-smollm2', 'motor-hy-mt3']);

export function criarClusterLocal({ levesMax = 2, onEvento = () => {} } = {}) {
  const tetoLeves = Math.max(1, Math.min(4, levesMax | 0 || 2));
  let sequencia = 0;
  const log = [];
  let pesadosAtivos = 0, levesAtivos = 0;
  let maxPesados = 0, maxLeves = 0, invarianteOk = true;
  let residente = null; // motor residente ou null; nunca dois
  let residenteMotor = null;
  let filaPesada = Promise.resolve();
  let filaMotor = Promise.resolve();
  const filaLeve = [];
  const registrar = (tipo, no, detalhe = '') => {
    const evento = { sequencia: ++sequencia, tipo, no, detalhe,
      pesadosAtivos, levesAtivos, residente };
    log.push(evento);
    if (pesadosAtivos > 1) invarianteOk = false;
    try { onEvento(evento); } catch { /* log nunca trava o trabalho */ }
    return evento;
  };
  const enfileirarPesado = fn => {
    const resultado = filaPesada.then(fn, fn);
    filaPesada = resultado.catch(() => {});
    return resultado;
  };
  const bombearLeves = () => {
    while (levesAtivos < tetoLeves && filaLeve.length) {
      const job = filaLeve.shift();
      levesAtivos++; maxLeves = Math.max(maxLeves, levesAtivos);
      registrar('inicio', job.no);
      Promise.resolve().then(job.fn).then(
        v => { levesAtivos--; registrar('fim', job.no); job.resolve(v); bombearLeves(); },
        e => { levesAtivos--; registrar('erro', job.no,
          String(e?.message || e || '').slice(0, 120)); job.reject(e); bombearLeves(); });
    }
  };
  const executar = (no, fn) => {
    const classe = CLASSE.get(no);
    if (!classe) return Promise.reject(new Error('no-cluster-desconhecido: ' + no));
    if (classe === 'leve')
      return new Promise((resolve, reject) => {
        filaLeve.push({ no, fn, resolve, reject }); bombearLeves();
      });
    return enfileirarPesado(async () => {
      pesadosAtivos++; maxPesados = Math.max(maxPesados, pesadosAtivos);
      registrar('inicio', no);
      try {
        const valor = await fn();
        pesadosAtivos--; registrar('fim', no);
        return valor;
      } catch (e) {
        pesadosAtivos--; registrar('erro', no,
          String(e?.message || e || '').slice(0, 120));
        throw e;
      }
    });
  };
  // Motor residente unico: carrega so depois de descarregar o
  // anterior aguardado; Parar (signal) cancela o trabalho e
  // descarrega aguardado antes de devolver a vaga pesada.
  const usarMotor = (no, motor, fn, { signal = null } = {}) => {
    if (!MOTORES.has(no))
      return Promise.reject(new Error('no-nao-e-motor: ' + no));
    const resultado = filaMotor.then(async () => {
      if (residente && residente !== no) {
        const anterior = residente, motorAnterior = residenteMotor;
        residente = null; residenteMotor = null;
        registrar('descarregando', anterior, 'trocar-de-motor');
        await motorAnterior?.descarregar?.();
        registrar('descarregado', anterior, 'trocar-de-motor');
      }
      return executar(no, async () => {
        if (residente !== no) {
          registrar('carregando', no);
          await motor.carregar({ signal });
          residente = no; residenteMotor = motor;
          registrar('residente', no);
        }
        try {
          return await fn({ signal });
        } catch (e) {
          if (signal?.aborted || e?.code === 'aborted') {
            residente = null; residenteMotor = null;
            registrar('descarregando', no, 'parar');
            await motor.descarregar();
            registrar('descarregado', no, 'parar');
          }
          throw e;
        }
      });
    }, () => usarMotor(no, motor, fn, { signal }));
    filaMotor = resultado.catch(() => {});
    return resultado;
  };
  return {
    executar, usarMotor,
    estado: () => ({ residente, invarianteOk,
      maxPesadosSimultaneos: maxPesados,
      maxLevesSimultaneos: maxLeves,
      pesadosAtivos, levesAtivos,
      nos: NOS_CLUSTER_LOCAL.map(n => ({ ...n })),
      log: [...log] }),
  };
}

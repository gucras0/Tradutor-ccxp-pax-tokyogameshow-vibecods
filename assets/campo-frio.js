// LIC-304 (Perplexity SWARM-PERPLEXITY-10): campo frio e
// procedimento registrado, nao temperatura inventada. Versao
// vista no rodape/run-header tem que bater com a esperada; relato
// quente invalida a rodada. Falha de campo vira caso de mock sem
// gastar fichinha antes de publicar de novo.
export function fieldRunRecord(input = {}) {
  // Rodape mostra v1.1.330, APP_VERSION e 1.1.330: mesmo campo.
  const normVer = v => String(v || '').trim().replace(/^v/i, '');
  const versionExpected = normVer(input.versionExpected);
  const versionSeen = normVer(input.versionSeen);
  const restMinutes = Number(input.restMinutes);
  const thermalReport = ['frio', 'morno', 'quente']
    .includes(input.thermalReport) ? input.thermalReport : 'nao-relatado';
  const reasons = [];
  if (!versionExpected || versionSeen !== versionExpected)
    reasons.push('versao-vista-divergente');
  if (!Number.isFinite(restMinutes) || restMinutes < 10)
    reasons.push('repouso-menor-10min');
  if (input.screenOff !== true) reasons.push('tela-nao-desligada-no-repouso');
  if (input.charging !== false) reasons.push('carregando-ou-nao-declarado');
  if (input.oldTabsClosed !== true) reasons.push('abas-velhas-abertas');
  if (thermalReport !== 'frio') reasons.push('relato-nao-frio');
  return { valid: reasons.length === 0, reasons, versionExpected,
    versionSeen: versionSeen || 'nao-informada', thermalReport,
    temperature: 'nao-medida', input: { ...input } };
}

const MOCK_FAILURES = {
  calor: 'aparelho fraco limita paralelismo e agrupamento de tokens',
  memoria: 'pagina grande termina ou para nomeado sem perder pronta',
  'service-worker': 'versao nova so ativa parado, sem livro e sem outra aba',
  cors: 'resposta sem CORS vira erro de rede nomeado, sem NO_PROOF',
  'chave-lotada': '429 pausa o grupo e reserva continua sem refazer pronta',
  retomada: 'interromper e retomar nao refaz parte pronta guardada',
  diagramacao: 'metrica igual reprova pagina, caixa, arte, coluna e fonte',
};
export function mockFailureCase(kind = '') {
  const known = Object.hasOwn(MOCK_FAILURES, kind);
  return { kind: known ? kind : 'desconhecida',
    assertion: known ? MOCK_FAILURES[kind]
      : 'falha nova precisa de caso nomeado antes de virar prova',
    spendsFichinha: false };
}
export const MOCK_FAILURE_KINDS = Object.keys(MOCK_FAILURES);

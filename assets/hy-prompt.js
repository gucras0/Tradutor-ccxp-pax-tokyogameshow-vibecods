// SPDX-License-Identifier: AGPL-3.0-only
// Prompt manual estilo Hy-MT3 (Tencent): nome completo da lingua.
// Ressalva: model card da Tencent NAO LIDO nesta rodada; formato
// veio de auditoria externa conferida no comportamento, nao se
// afirma 'oficial' sem pinar e ler a fonte.
// em ingles, sem system prompt e sem depender do template de chat
// embutido no GGUF (externa 22/12: template pode renderizar sem
// turno do assistente e trocar a lingua de saida).
const NOMES = new Map(Object.entries({
  'pt': 'Brazilian Portuguese', 'pt-br': 'Brazilian Portuguese',
  'português': 'Portuguese', 'portugues': 'Portuguese',
  'português brasileiro': 'Brazilian Portuguese',
  'portugues brasileiro': 'Brazilian Portuguese',
  'en': 'English', 'inglês': 'English', 'ingles': 'English', 'english': 'English',
  'ja': 'Japanese', 'japonês': 'Japanese', 'japones': 'Japanese', 'japanese': 'Japanese',
  'es': 'Spanish', 'espanhol': 'Spanish', 'spanish': 'Spanish',
  'fr': 'French', 'francês': 'French', 'frances': 'French', 'french': 'French',
  'de': 'German', 'alemão': 'German', 'alemao': 'German', 'german': 'German',
  'it': 'Italian', 'italiano': 'Italian', 'italian': 'Italian',
  'ko': 'Korean', 'coreano': 'Korean', 'korean': 'Korean',
  'zh': 'Chinese', 'chinês': 'Chinese', 'chines': 'Chinese', 'chinese': 'Chinese',
  'ru': 'Russian', 'russo': 'Russian', 'russian': 'Russian',
  'ar': 'Arabic', 'árabe': 'Arabic', 'arabe': 'Arabic', 'arabic': 'Arabic',
  'hi': 'Hindi', 'hindi': 'Hindi',
  'guarani': 'Guarani', 'gn': 'Guarani',
}));
export function nomeCompletoLinguaHy(lingua = 'português brasileiro') {
  const s = String(lingua || '').trim();
  return NOMES.get(s.toLowerCase()) || s || 'Brazilian Portuguese';
}
export function promptOficialHyMt3(texto, { lingua = 'português brasileiro', glossario = '' } = {}) {
  const alvo = nomeCompletoLinguaHy(lingua);
  const pares = String(glossario || '').split(/[;\n]/).map(x => x.trim()).filter(Boolean)
    .map(x => { const i = x.indexOf('='); return i > 0
      ? '`' + x.slice(0, i).trim() + '` translates to `' + x.slice(i + 1).trim() + '`' : null; })
    .filter(Boolean);
  const instrucao = 'Translate the following text into ' + alvo +
    '. Note that you should only output the translated result without any additional explanation:\n' + texto;
  return pares.length
    ? 'Reference the following translations:\n' + pares.join('\n') + '\n' + instrucao
    : instrucao;
}

// neuro-ui.js — escolha explícita de método/origem (LIC-141).
// Módulo preguiçoso: o index enxuto só guarda a seção vazia, como
// o modelo local. Nada aqui baixa modelo; só monta os controles.
export function mountNeuroUi(container, { lingua, onChange } = {}) {
  if (!container || container.dataset.montado) return null;
  container.dataset.montado = '1';
  const doc = container.ownerDocument;
  const mk = (tag, text) => {
    const el = doc.createElement(tag);
    if (text) el.textContent = text;
    return el;
  };
  const origemLabel = mk('label', 'Língua de origem');
  origemLabel.htmlFor = 'lingua-origem';
  const origem = mk('select');
  origem.id = 'lingua-origem';
  origem.setAttribute('aria-label', 'Traduzir de');
  const auto = mk('option', 'Detectar automaticamente (IA geral)');
  auto.value = '';
  origem.append(auto);
  if (lingua) for (const o of lingua.options) origem.append(o.cloneNode(true));
  const metodoLabel = mk('label', 'Método de tradução');
  metodoLabel.htmlFor = 'metodo-traducao';
  const metodo = mk('select');
  metodo.id = 'metodo-traducao';
  metodo.setAttribute('aria-label', 'Método de tradução');
  const llm = mk('option', 'IA geral'); llm.value = 'llm';
  const neural = mk('option', 'Neurotradução neural — NLLB-200 local');
  neural.value = 'neural';
  metodo.append(llm, neural);
  const nota = mk('p',
    'Neurotradução: NLLB-200 neste aparelho, sem chave; ~600 MB na 1ª vez, ' +
    'pode esquentar. Licença CC-BY-NC 4.0 (não comercial), opcional. ' +
    'Origem explícita; qualidade NÃO MEDIDA, QA e gate conferem.');
  nota.className = 'nota';
  origem.addEventListener('change', () => onChange?.());
  metodo.addEventListener('change', () => onChange?.());
  container.append(origemLabel, origem, metodoLabel, metodo, nota);
  return { origem, metodo };
}

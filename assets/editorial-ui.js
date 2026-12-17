// editorial-ui.js — prova editorial à pessoa (Qwen E4): manifesto
// G1/G2/G3 visível e registro de inspeção amarrado ao fingerprint
// do PDF entregue. Módulo preguiçoso: só carrega quando há
// manifesto para mostrar, fora da carga inicial do celular.
export function paintEditorialProof({ api, project, container, say,
  onError }) {
  if (!project?.editorialManifest || !container) return null;
  const box = document.createElement('section');
  box.id = 'prova-editorial'; box.className = 'bolha';
  box.setAttribute('role', 'status');
  const title = document.createElement('p');
  title.className = 'quem';
  title.textContent = 'Prova editorial — capa, miolo e livro';
  const body = document.createElement('p'); body.className = 'nota';
  const paint = () => {
    body.textContent = Object.entries(project.editorialManifest.stages)
      .map(([k, s]) => `${k}: ${s.status}` +
        (s.reasons.length ? ' — ' + s.reasons[0] : '')).join(' · ');
  };
  paint(); box.append(title, body);
  for (const [tipo, rotulo] of [
    ['capa-visual', 'Registrar inspeção da capa'],
    ['miolo-visual', 'Registrar inspeção do miolo'],
    ['outsider', 'Registrar leitura de pessoa de fora']]) {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'saida-linha mini';
    btn.textContent = rotulo;
    btn.addEventListener('click', () => {
      try {
        const por = (window.prompt?.(
          'Quem inspecionou? (seu nome ou apelido)') || '').trim() ||
          'pessoa';
        api.registrarEvidenciaEditorial(project, tipo, { por });
        project.editorialManifest = api.editorialManifestFromProject(
          project, { pdfReady: !!project.pdfGate?.allowed });
        paint();
        say?.('Inspeção registrada e amarrada a este PDF.');
      } catch (e) { onError?.(e); }
    });
    box.append(btn);
  }
  container.append(box);
  return box;
}

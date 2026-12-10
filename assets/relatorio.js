// Relatório visual exportável: tradução + aprendizado viram slides
// HTML bonitos num arquivo só — abre em qualquer navegador, mostra
// para a comunidade, guarda ou imprime. Gerado no aparelho, sem
// servidor e sem inventar número: só o que está no projeto/grafo.
export const escHtml = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const bar = (label, value, total) => `<div class="bar-row"><span>${escHtml(label)}</span><div class="bar"><i style="width:${pct(value, total)}%"></i></div><strong>${value}/${total} · ${pct(value, total)}%</strong></div>`;

export function buildVisualReport({ project = null, learn = null, libraryCount = 0, annotations = [], exportedAt = new Date() } = {}) {
  const parts = project?.parts || [];
  const doneParts = parts.filter(p => p.translation).length;
  const okParts = parts.filter(p => p.status === 'conferida').length;
  const glossary = project?.glossary || [];
  const nodes = learn?.graph?.nodes || [];
  const learned = nodes.filter(n => n.status === 'aprendido').length;
  const exam = learn?.exam;
  const title = project?.pdfName ? project.pdfName.replace(/\.pdf$/i, '') : (learn?.topic || 'Tradutor de Livros RPG');
  const slides = [];

  slides.push(`<section class="slide cover"><p class="kicker">Tradutor de Livros RPG · Rubik's Cube Human Rights</p>
<h1>${escHtml(title)}</h1>
<p class="lead">Relatório visual da tradução e do aprendizado — números crus, sem maquiar.</p>
<p><small>Exportado em ${escHtml(exportedAt.toLocaleString('pt-BR'))} · gerado no aparelho da pessoa · o livro oficial manda no vocabulário</small></p></section>`);

  slides.push(`<section class="slide"><h2>Em números</h2>
${bar('Partes traduzidas', doneParts, parts.length)}
${bar('Partes conferidas', okParts, parts.length)}
${bar('Conceitos aprendidos', learned, nodes.length)}
<div class="cards">
<div class="card"><strong>${project?.pages?.length || 0}</strong><span>páginas</span></div>
<div class="card"><strong>${glossary.length}</strong><span>termos no glossário</span></div>
<div class="card"><strong>${libraryCount}</strong><span>referências na biblioteca</span></div>
<div class="card"><strong>${annotations.length}</strong><span>anotações de revisão</span></div>
</div></section>`);

  if (parts.length) slides.push(`<section class="slide"><h2>Tradução, parte a parte</h2>
<table><thead><tr><th>Parte</th><th>Páginas</th><th>Status</th></tr></thead><tbody>
${parts.map((p, i) => `<tr><td>${i + 1}</td><td>${escHtml(p.start)}–${escHtml(p.end)}</td><td>${escHtml(p.status || (p.translation ? 'traduzida' : 'pendente'))}</td></tr>`).join('')}
</tbody></table>
${parts.some(p => p.report) ? `<h3>Conferência</h3>${parts.filter(p => p.report).map((p, i) => `<p><strong>Parte ${i + 1}:</strong> ${escHtml(String(p.report).slice(0, 400))}</p>`).join('')}` : ''}
</section>`);

  if (glossary.length) slides.push(`<section class="slide"><h2>Glossário que manda</h2>
<p>Terminologia dos originais e das traduções oficiais. Onde conflitar com o livro oficial, vale o livro.</p>
<table><thead><tr><th>Original</th><th>Tradução</th><th>Fonte</th></tr></thead><tbody>
${glossary.slice(0, 60).map(g => `<tr><td>${escHtml(g.original)}</td><td>${escHtml(g.translation)}</td><td>${escHtml(g.source || g.fonte || '')}</td></tr>`).join('')}
</tbody></table>${glossary.length > 60 ? `<p><small>…e mais ${glossary.length - 60} termos no projeto.</small></p>` : ''}</section>`);

  if (nodes.length || learn?.passos?.length) slides.push(`<section class="slide"><h2>Aprendizado</h2>
${learn?.topic ? `<p><strong>Tema:</strong> ${escHtml(learn.topic)}${learn.goal ? ` · <strong>Objetivo:</strong> ${escHtml(learn.goal)}` : ''}</p>` : ''}
${bar('Conceitos aprendidos', learned, nodes.length)}
<ul>${nodes.map(n => `<li>${n.status === 'aprendido' ? '●' : '○'} <strong>${escHtml(n.title)}</strong> — ${escHtml(n.status || 'aprendendo')}${n.dueAt ? ` · revisão ${escHtml(new Date(n.dueAt).toLocaleDateString('pt-BR'))}` : ''}</li>`).join('')}</ul>
${exam?.score ? `<p><strong>Modo prova:</strong> nota ${escHtml(exam.score.nota)} (${escHtml(exam.score.acertos)} de ${escHtml(exam.score.total)}).</p>` : ''}
</section>`);

  slides.push(`<section class="slide"><h2>Próximo passo</h2>
<ul>
<li>Conferir lado a lado e reexportar nos formatos marcados.</li>
<li>Revisar os conceitos na data da revisão espaçada.</li>
<li>Achou defeito? Ticket no GitHub com aparelho, o que apertou e o que aconteceu.</li>
</ul>
<p class="lead">Língua imposta fecha; a sua abre. Use sua IA para traduzir RPG e não para fazer esquema de corrupção.</p>
<p><small>Feito por guca0, Rubik's Cube Human Rights, Claude, Muse, Google AI, ChatGPT, OpenAI e DeepSeek.</small></p></section>`);

  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Relatório visual — ${escHtml(title)}</title>
<style>
*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#17243d;color:#17243d}
.deck{height:100svh;overflow-y:auto;scroll-snap-type:y mandatory}
.slide{min-height:100svh;scroll-snap-align:start;display:flex;flex-direction:column;justify-content:center;gap:14px;padding:32px clamp(18px,6vw,72px);background:linear-gradient(160deg,#fff8df,#f3e2ae);border-bottom:6px solid #f4c542}
.cover{background:linear-gradient(160deg,#17243d,#24365e);color:#fff8df}
.kicker{letter-spacing:.08em;text-transform:uppercase;font-weight:700;color:#f4c542}
h1{font-family:Georgia,serif;font-size:clamp(2rem,7vw,4rem);line-height:1.05;margin:0}
h2{font-family:Georgia,serif;font-size:clamp(1.6rem,5vw,2.6rem);margin:0}
.lead{font-size:clamp(1.05rem,3vw,1.4rem)}
.bar-row{display:grid;grid-template-columns:minmax(120px,1fr) 2fr auto;gap:12px;align-items:center}
.bar{height:20px;background:#fff;border:2px solid #c9a227;border-radius:999px;overflow:hidden}
.bar i{display:block;height:100%;background:#f4c542}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px}
.card{background:#fffdf4;border:2px solid #c9a227;border-radius:18px;padding:18px;text-align:center}
.card strong{display:block;font-size:2.2rem}.card span{color:#7a5c00}
table{width:100%;border-collapse:collapse;background:#fffdf4;border-radius:14px;overflow:hidden}
th,td{padding:10px 12px;text-align:left;border-bottom:1px solid #e3d5a8}
nav{position:fixed;right:14px;bottom:14px;display:flex;gap:8px;z-index:5}
nav button{min-height:52px;min-width:52px;border:0;border-radius:999px;background:#f4c542;color:#17243d;font-size:1.2rem;font-weight:800;cursor:pointer}
@media print{.deck{height:auto;overflow:visible}nav{display:none}.slide{min-height:auto;page-break-after:always}}
</style></head><body>
<main class="deck" id="deck">${slides.join('\n')}</main>
<nav><button id="prev" aria-label="Slide anterior">↑</button><button id="next" aria-label="Próximo slide">↓</button></nav>
<script>
const deck=document.getElementById('deck'),slides=[...document.querySelectorAll('.slide')];let at=0;
const go=n=>{at=Math.max(0,Math.min(slides.length-1,n));slides[at].scrollIntoView({behavior:'smooth'})};
document.getElementById('next').onclick=()=>go(at+1);
document.getElementById('prev').onclick=()=>go(at-1);
addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key===' ')go(at+1);if(e.key==='ArrowUp')go(at-1)});
deck.addEventListener('scroll',()=>{at=Math.round(deck.scrollTop/innerHeight)},{passive:true});
</script></body></html>`;
}

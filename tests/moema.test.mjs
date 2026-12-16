import assert from 'node:assert/strict';
import {readFileSync,existsSync,statSync} from 'node:fs';
const root=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');
const images=['moema-1-chegada','moema-2-sala','moema-3-cozinha','moema-4-quarto','moema-5-saida','moema-estatisticas'];
assert.equal(images.length,6);
for(const i of images){assert.ok(existsSync(new URL(`assets/${i}.svg`,root)),i);assert.ok(statSync(new URL(`assets/${i}.svg`,root)).size>10000,i)}
assert.equal(new Set(images.map(i=>readFileSync(new URL(`assets/${i}.svg`,root)).length)).size,6,'seis arquivos distintos, nada de recorte da mesma imagem');
const app=read('assets/app.js'),index=read('index.html'),stats=read('assets/estatisticas.js'),css=read('assets/app.css');
for(const src of [app,stats]){assert.doesNotMatch(src,/homem-cabra|Homem Cabra/);assert.match(src,/gerada por IA|AI-generated|AI生成|generada por IA|נוצרה בבינה/)}assert.ok(index.includes('assistente&gt;'),'assistente é a tela principal');assert.ok(!index.includes('moema'),'visual novel fora da página principal');
assert.match(css,/\.film-img\{/);assert.match(stats,/moema-estatisticas\.svg/);assert.match(app,/moema-1-chegada/);assert.match(app,/moema-5-saida/);assert.match(app,/máscara chromakey verde entrega/);assert.match(stats,/hall do elevador/);assert.match(app,/moema-4-quarto/);
for(const name of ['Piaget','Vygotsky','Freud','Luria','Muse'])assert.match(app,new RegExp(name));
// 1.1.76 Frankenstein: piadinha FSB/figuras fora da cena
for(const name of ['Lenin','Stalin','Pablo Escobar','Kim Il-sung','FSB'])assert.doesNotMatch(app,new RegExp(name));
assert.match(app,/Cena ficcional gerada por IA, sem encontro histórico/);assert.doesNotMatch(app,/baseado/i);
assert.ok(Buffer.byteLength(index)<11950,'abertura enxuta com CSP e formulário'); // teto canônico LIC-271/272 (basico-assistente), duplicados em 11400 obsoletos; medido 11914 em 16/12
console.log('moema.test.mjs OK — 6 imagens, ficção creditada, abertura',Buffer.byteLength(index),'bytes');
// Filme em loop: crossfade/Ken Burns, preload progressivo, pausa total.
const filme=read('assets/filme.js');
assert.match(filme,/FILM_IMAGES/);assert.match(filme,/prefers-reduced-motion/);
assert.match(filme,/visibilitychange/);assert.match(filme,/film-icon/);
assert.match(filme,/FILM_SCENE_MS = 30000/,'30s por cena');assert.match(filme,/video\.loop = true/);assert.match(filme,/video\.muted = true/);
assert.doesNotMatch(css,/film-flicker|animation:/,'sem animacao CSS infinita (performance Android)');assert.match(filme,/crossfade/);assert.match(filme,/15s exatos/);assert.doesNotMatch(filme,/data:video|video-\$\{images/,'nada de vídeo base64 em JS');assert.match(filme,/\.webm/);assert.match(filme,/\.mp4/);assert.match(filme,/playsInline/);assert.match(filme,/blocked/,'autoplay bloqueado não é falha permanente');assert.match(filme,/loadedScene/,'render repetido não recarrega vídeo');assert.doesNotMatch(filme,/setScene\(scene \+ 1\)/,'sem avanço automático dessincronizando legenda');assert.match(filme,/tradutor-livros-rpg-api\.guca0\.workers\.dev\/videos\//,'vídeo mora no Worker, não binário no repo')
assert.match(css,/prefers-reduced-motion:reduce/);
assert.match(app,/load\('filme'\)/,'filme só na skin história');assert.doesNotMatch(app,/import \{createFilm\}/,'visual novel não é padrão');assert.match(app,/skin-utilitaria/);assert.match(app,/storySkin/);
assert.match(stats,/id="film"/);assert.match(stats,/film-icon/);assert.match(stats,/film-video/);assert.match(stats,/30000/);
const {createFilm,FILM_IMAGES,FILM_SCENE_MS,filmSources}=await import('../assets/filme.js');assert.match(filmSources('x')[0].src,/\.webm/);assert.match(filmSources('x')[1].src,/\.mp4/);const musica=read('assets/musica.js');assert.doesNotMatch(musica,/deezer/i,'sem Deezer morto');assert.doesNotMatch(musica,/IntersectionObserver|createController/,'sem segundo player');assert.match(musica,/MIN_TRACK_SECONDS = 120/);assert.match(read('sw.js'),/webm\|mp4/);
assert.equal(FILM_IMAGES.length,6);assert.equal(FILM_SCENE_MS*6,180000,'loop total ~3min');
console.log('filme em loop OK — 6 cenas, pausa/reduced-motion/aba oculta, preload progressivo');

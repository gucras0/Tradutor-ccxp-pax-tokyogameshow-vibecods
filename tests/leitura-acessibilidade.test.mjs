import assert from 'node:assert';
import {readFileSync,readdirSync} from 'node:fs';
import {alignedPairs,lookupTerm,buildDictionary,dictionaryMarkdown,printHtml,exportProjectBundle,parseProjectBundle,makeAnnotation,exportAnnotations,parseAnnotationsImport,buildAnnotationFixPrompt,parseAnnotationFixes,applyAnnotationFixes} from '../assets/leitura.js';
import {loadA11y,saveA11y,A11Y_DEFAULTS} from '../assets/acessibilidade.js';
import {KNOWN_LAWS,lexmlUrl,legalSearchLinks,parseLegalArticle,legalReferenceText,LEGAL_RANK} from '../assets/juridico.js';
const project={pdfName:'livro.pdf',pages:['Seasoned heroes fight.\n\nThe Seasoned hero rests.'],
 glossary:[{original:'Seasoned',translation:'Experiente',source:'SWADE PT-BR',forbidden:['Calejado']}],
 parts:[{start:1,end:1,source:'Seasoned heroes fight.',translation:'Heróis Experientes lutam.',status:'pronto'}]};
// Leitor ao tocar: glossário manda, memória é reserva, desconhecido honesto.
assert.equal(alignedPairs(project).length,1);
const hit=lookupTerm('Experiente',{glossary:project.glossary,pairs:alignedPairs(project)});
assert.equal(hit.source,'glossário');assert.equal(hit.original,'Seasoned');
assert.deepEqual(hit.forbidden,['Calejado']);assert.match(hit.examples[0].source,/Seasoned heroes/);
assert.equal(lookupTerm('lutam',{memory:[{source:'heroes fight',translation:'heróis lutam'}]}).source,'memória');
assert.equal(lookupTerm('inexistente',{}).found,false);
// Dicionário: verbete com exemplos do próprio livro.
const dict=buildDictionary(project);
assert.equal(dict[0].occurrences,2);assert.ok(dict[0].examples.length>=1);
assert.match(dictionaryMarkdown(dict),/Seasoned = Experiente/);
assert.match(dictionaryMarkdown(dict),/Não usar: Calejado/);
// Impressão A4 frente e verso: margem interna espelhada.
const html=printHtml({title:'Livro <b>',chapters:[{title:'Cap 1',text:'Um.\n\nDois.'}],gutterMm:25});
assert.match(html,/@page\{size:A4/);assert.match(html,/@page:left/);assert.match(html,/@page:right/);
assert.match(html,/25mm/);assert.match(html,/counter\(page\)/);assert.doesNotMatch(html,/<b>/);
// Projeto único: ida e volta, sem chave, formato errado recusado.
const bundle=exportProjectBundle({project:{...project,apiKey:'segredo',layoutPages:[{images:[1],fontFiles:{a:1}}]},
 memory:[{source:'a',translation:'b'}],library:[{name:'ref.txt',text:'texto'}],target:'português brasileiro'});
assert.doesNotMatch(bundle,/segredo/);
const back=parseProjectBundle(bundle);
assert.equal(back.project.glossary[0].translation,'Experiente');
assert.equal(back.memory.length,1);assert.equal(back.library.length,1);
assert.deepEqual(back.project.layoutPages[0].images,[]);
assert.throws(()=>parseProjectBundle('{"format":"outro"}'),/não é um projeto/);
// Acessibilidade: padrões e persistência.
const store={v:{},getItem(k){return this.v[k]||null},setItem(k,val){this.v[k]=val}};
assert.deepEqual(loadA11y(store),A11Y_DEFAULTS);
saveA11y(store,{dislexia:true,contraste:true});
assert.equal(loadA11y(store).dislexia,true);assert.equal(loadA11y(store).voz,false);
// Offline: SW pré-cacheia todos os motores e a abertura.
const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
for(const f of readdirSync(new URL('../assets/',import.meta.url)).filter(f=>/\.(js|css)$/.test(f)&&!['partida.js','voxel.js'].includes(f)))
 assert.ok(f.endsWith('.css')?sw.includes('assets/app.css')&&sw.includes('?v=${VERSION}'):sw.includes(`'${f.replace(/\.js$/,'')}'`),`SW sem ${f}`);
assert.match(sw,/precache/);assert.match(sw,/cdn\.jsdelivr\.net/);
// Anotações tipo Plannotator: marcar, comentar, IA corrige de uma vez.
const nota=makeAnnotation({excerpt:'Heróis Experientes lutam.',comment:'Concordância: Experientes está certo, manter.',kind:'termo'});
assert.throws(()=>makeAnnotation({excerpt:'',comment:'x'}),/Marque um trecho/);
assert.equal(parseAnnotationsImport(exportAnnotations([nota]))[0].id,nota.id);
const prompt=buildAnnotationFixPrompt(project,[nota]);
assert.match(prompt,/Seasoned = Experiente/);assert.match(prompt,/não usar: Calejado/);assert.match(prompt,new RegExp(nota.id));
const fixes=parseAnnotationFixes('```json\n[{"id":"'+nota.id+'","corrected":"Heróis Experientes lutam juntos."}]\n```');
const proj2=JSON.parse(JSON.stringify(project));
const notas=[nota,makeAnnotation({excerpt:'trecho que não existe',comment:'sumiu'})];
const res=applyAnnotationFixes(proj2,notas,[...fixes,{id:notas[1].id,corrected:'x'}]);
assert.equal(res.applied,1);assert.equal(res.missing,1);
assert.match(proj2.parts[0].translation,/lutam juntos/);
assert.equal(notas[0].status,'resolvida');assert.equal(notas[1].status,'aberta');
// Referência jurídica pública: fonte oficial, artigo/linha, hierarquia.
assert.ok(KNOWN_LAWS.some(l=>/13\.709/.test(l.name)));
assert.match(lexmlUrl(KNOWN_LAWS[1].urn),/lexml\.gov\.br\/urn\/urn:lex:br:federal:lei:2018-08-14;13709/);
assert.ok(legalSearchLinks('lgpd').every(l=>/^https:\/\//.test(l.url)));
const parsed=parseLegalArticle('Art. 7º O tratamento de dados pessoais somente poderá ser realizado nas seguintes hipóteses:\nI - mediante o fornecimento de consentimento;\nArt. 8º O consentimento deverá ser fornecido por escrito.');
assert.equal(parsed.articles.length,2);assert.equal(parsed.articles[1].startLine,3);
const ref=legalReferenceText({law:'LGPD — Lei nº 13.709/2018',url:lexmlUrl(KNOWN_LAWS[1].urn),text:'Art. 7º texto'});
assert.match(ref.text,/abaixo do livro oficial e do glossário/);
assert.match(ref.text,/\[linha 1\] Art\. 7º/);
assert.match(LEGAL_RANK,/vale o livro\/glossário/);
console.log('leitura-acessibilidade.test.mjs OK — tocar, anotações, dicionário, A4, projeto, a11y, offline');

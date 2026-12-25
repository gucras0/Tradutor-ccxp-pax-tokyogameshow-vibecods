import assert from 'node:assert/strict';
import { fitMangaPaintBox, fitMangaSpeechExactAnchor } from '../assets/manga.js';
// Gustavo: texto muito grande no balaozinho; tamanho certo caber
// no retangulo onde estava antes, fonte/quebra/centro legiveis.
const measure=(t,s)=>t.length*s*0.55;
const box={x:250,y:300,width:70,height:110};
const r=fitMangaPaintBox(box,'Precisamos sair daqui',626,900,[],measure,
  {anchor:box,transparent:true});
assert.ok(r,'cabe');
assert.ok(r.box.width<=105,`nao expande demais: ${r.box.width}`);
assert.ok(r.layout.size>=12 && r.layout.size<=16,`fonte certa legivel: ${r.layout.size}`);
assert.ok(Math.abs((r.textRect.x+r.textRect.width/2)-(box.x+box.width/2))<=8,'centro x na ancora');
assert.ok(Math.abs((r.textRect.y+r.textRect.height/2)-(box.y+box.height/2))<=18,'centro y na ancora');
assert.ok(r.textRect.width<=r.box.width && r.textRect.height<=r.box.height,'sem cortar');
const box2={x:250,y:300,width:90,height:70};
const r2=fitMangaSpeechExactAnchor(box2,'Vamos embora agora',626,900,[],measure,{anchor:box2});
assert.ok(r2); assert.ok(r2.layout.size<=16,`ancora exata fonte nao gigante: ${r2.layout.size}`);
assert.ok(r2.textRect.x>=box2.x-2 && r2.textRect.x+r2.textRect.width<=box2.x+box2.width+2,'texto no retangulo antes');
assert.ok(Math.abs((r2.textRect.x+r2.textRect.width/2)-(box2.x+box2.width/2))<=3,'centrado');
console.log('texto tamanho retangulo ok');

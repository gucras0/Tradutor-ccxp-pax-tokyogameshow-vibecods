import test from 'node:test'; import assert from 'node:assert/strict';
import { preserveMangaRegion } from '../assets/manga.js';
// Critério: putImageData da limpeza não restaura retrato original sobre
// lettering já pintado fora dos retângulos de limpeza.
test('preserveRegion mantém pintura atual fora da limpeza', () => {
  const current=new Uint8ClampedArray(6*6*4),region={x:2,y:2,width:6,height:6,data:new Uint8ClampedArray(6*6*4)};
  for(let i=0;i<current.length;i+=4){current[i]=10;current[i+3]=255}
  for(let i=0;i<region.data.length;i+=4){region.data[i]=240;region.data[i+3]=255}
  const out=preserveMangaRegion(current,region,[{x:2,y:2,width:2,height:6}]);
  const px=(x,y)=>out[((y-region.y)*region.width+(x-region.x))*4];
  assert.equal(px(2,5),240); assert.equal(px(6,5),10);
  assert.equal(out.preservadosPixels,24);
});

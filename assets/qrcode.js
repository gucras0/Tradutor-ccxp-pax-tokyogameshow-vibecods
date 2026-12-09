// QR próprio, zero dependência: modo byte, correção M, versões 1–40
// (payload forense com hashes inteiros passa da v10). Tabelas são as
// constantes padrão do QR; grupos/alinhamento derivados por fórmula.
const ECC_PER_BLOCK=[0,10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26,26,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28];
const NUM_BLOCKS=[0,1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,17,17,18,20,21,23,25,26,28,29,31,33,35,37,38,40,43,45,47,49];
const rawModules=v=>{let r=(16*v+128)*v+64;
 if(v>=2){const n=Math.floor(v/7)+2;r-=(25*n-10)*n-55;if(v>=7)r-=36}return r};
const dataCodewords=v=>Math.floor(rawModules(v)/8)-ECC_PER_BLOCK[v]*NUM_BLOCKS[v];
function alignPositions(v,size){if(v===1)return[];
 const n=Math.floor(v/7)+2;
 const step=v===32?26:Math.floor((v*4+n*2+1)/(n*2-2))*2;
 const out=[];for(let i=0;i<n-1;i++)out.push(size-7-i*step);
 return [...out.reverse(),6].sort((a,b)=>a-b)}
const EXP=new Uint8Array(512),LOG=new Uint8Array(256);
for(let i=0,x=1;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x&256)x^=0x11d}
for(let i=255;i<512;i++)EXP[i]=EXP[i-255];
const mul=(a,b)=>a&&b?EXP[LOG[a]+LOG[b]]:0;
function rsDivisor(deg){const r=new Uint8Array(deg);r[deg-1]=1;
 for(let i=0;i<deg;i++)for(let j=0;j<deg;j++){r[j]=mul(r[j],EXP[i]);if(j+1<deg)r[j]^=r[j+1]}
 return r}
function rsRemainder(data,div){const r=new Uint8Array(div.length);
 for(const b of data){const factor=b^r[0];r.copyWithin(0,1);r[r.length-1]=0;
  div.forEach((c,i)=>{r[i]^=mul(c,factor)})}
 return r}
export function qrMatrix(text){
 const bytes=new TextEncoder().encode(String(text));
 let version=0,dataCw=0;
 for(let v=1;v<=40;v++){const cap=dataCodewords(v);
  const lenBits=v<10?8:16;
  if(4+lenBits+bytes.length*8<=cap*8){version=v;dataCw=cap;break}}
 if(!version)throw new Error('QR: texto grande demais pra versão 40-M ('+bytes.length+' bytes)');
 const bits=[];const push=(val,len)=>{for(let i=len-1;i>=0;i--)bits.push((val>>>i)&1)};
 push(0b0100,4);push(bytes.length,version<10?8:16);
 bytes.forEach(b=>push(b,8));
 push(0,Math.min(4,dataCw*8-bits.length));
 while(bits.length%8)bits.push(0);
 for(let pad=0xec;bits.length<dataCw*8;pad^=0xec^0x11)push(pad,8);
 const data=[];for(let i=0;i<bits.length;i+=8)data.push(parseInt(bits.slice(i,i+8).join(''),2));
 const blocks=[];let at=0;const div=rsDivisor(ECC_PER_BLOCK[version]);
 const rawCw=Math.floor(rawModules(version)/8),nb=NUM_BLOCKS[version];
 const shortLen=Math.floor(rawCw/nb),longCount=rawCw%nb;
 for(let k=0;k<nb;k++){const size=shortLen-ECC_PER_BLOCK[version]+(k>=nb-longCount?1:0);
  const block=data.slice(at,at+size);at+=size;
  blocks.push({data:block,ec:[...rsRemainder(block,div)]})}
 const codewords=[];
 for(let i=0;blocks.some(b=>i<b.data.length);i++)for(const b of blocks)if(i<b.data.length)codewords.push(b.data[i]);
 for(let i=0;i<ECC_PER_BLOCK[version];i++)for(const b of blocks)codewords.push(b.ec[i]);
 const size=version*4+17;
 const m=Array.from({length:size},()=>new Array(size).fill(null));
 const set=(x,y,v)=>{if(x>=0&&x<size&&y>=0&&y<size)m[y][x]=v};
 const finder=(x,y)=>{for(let dy=-1;dy<8;dy++)for(let dx=-1;dx<8;dx++){
  const xx=x+dx,yy=y+dy;if(xx<0||xx>=size||yy<0||yy>=size)continue;
  m[yy][xx]=dx>=0&&dx<7&&dy>=0&&dy<7&&(dx===0||dx===6||dy===0||dy===6||(dx>=2&&dx<=4&&dy>=2&&dy<=4))}};
 finder(0,0);finder(size-7,0);finder(0,size-7);
 for(let i=8;i<size-8;i++){m[6][i]=i%2===0;m[i][6]=i%2===0}
 const align=alignPositions(version,size);
 for(const cy of align)for(const cx of align){
  if((cx===6&&cy===6)||(cx===6&&cy===size-7)||(cx===size-7&&cy===6))continue;
  for(let dy=-2;dy<3;dy++)for(let dx=-2;dx<3;dx++)
   m[cy+dy][cx+dx]=Math.max(Math.abs(dx),Math.abs(dy))!==1}
 // áreas reservadas: formato + módulo escuro + versão
 for(let i=0;i<6;i++){m[i][8]=false;m[8][i]=false}
 m[7][8]=false;m[8][7]=false;m[8][8]=false;
 for(let i=0;i<8;i++)m[size-1-i][8]=false;
 for(let i=0;i<8;i++)m[8][size-1-i]=false;
 m[size-8][8]=true;
 if(version>=7)for(let i=0;i<6;i++)for(let j=0;j<3;j++){m[i][size-11+j]=false;m[size-11+j][i]=false}
 const dataBits=[];codewords.forEach(b=>push2(dataBits,b));
 function push2(arr,b){for(let i=7;i>=0;i--)arr.push((b>>>i)&1)}
 const remainder=rawModules(version)%8;
 for(let i=0;i<remainder;i++)dataBits.push(0);
 let bi=0,up=true;
 for(let x=size-1;x>0;x-=2){if(x===6)x--;
  for(let n=0;n<size;n++){const y=up?size-1-n:n;
   for(const xx of[x,x-1])if(m[y][xx]===null){
    let bit=bi<dataBits.length?dataBits[bi++]:0;
    if((xx+y)%2===0)bit^=1; // máscara 0
    m[y][xx]=!!bit}}
  up=!up}
 // formato: EC M = 00, máscara 0
 let fmt=0b00000;let rem=fmt;
 for(let i=0;i<10;i++)rem=(rem<<1)^(((rem>>>9)&1)*0x537);
 const format=((fmt<<10)|(rem&0x3ff))^0x5412;
 const fb=i=>((format>>>i)&1)===1;
 for(let i=0;i<6;i++)m[i][8]=fb(i);
 m[7][8]=fb(6);m[8][8]=fb(7);m[8][7]=fb(8);
 for(let i=9;i<15;i++)m[8][14-i]=fb(i);
 for(let i=0;i<8;i++)m[8][size-1-i]=fb(i);
 for(let i=8;i<15;i++)m[size-15+i][8]=fb(i);
 m[size-8][8]=true;
 if(version>=7){let vrem=version;for(let i=0;i<12;i++)vrem=(vrem<<1)^(((vrem>>>11)&1)*0x1f25);
  const vbits=(version<<12)|(vrem&0xfff);
  for(let i=0;i<18;i++){const bit=((vbits>>>i)&1)===1;
   m[Math.floor(i/3)][size-11+i%3]=bit;m[size-11+i%3][Math.floor(i/3)]=bit}}
 return{version,size,modules:m};
}
export function qrSvg(text,{scale=8,quiet=4}={}){
 const{size,modules}=qrMatrix(text);const dim=(size+quiet*2)*scale;let d='';
 modules.forEach((row,y)=>row.forEach((v,x)=>{if(v)d+=`M${(x+quiet)*scale} ${(y+quiet)*scale}h${scale}v${scale}h-${scale}z`}));
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${dim}" height="${dim}" viewBox="0 0 ${dim} ${dim}"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

// Le um PNG RGBA de 8 bits (o que o Pillow grava) sem biblioteca, pra um teste conferir pixel. Uso: const {w,h,cor}=require('./ler_png')(arquivo); cor(x,y) = 'r,g,b,a'
const fs=require('fs'),zlib=require('zlib');
module.exports=arq=>{ const b=fs.readFileSync(arq), w=b.readUInt32BE(16), h=b.readUInt32BE(20), partes=[]; if(b[24]!==8||b[25]!==6) throw new Error(arq+': so RGBA de 8 bits');
 for(let p=8;p<b.length;){ const n=b.readUInt32BE(p); if(b.toString('latin1',p+4,p+8)==='IDAT') partes.push(b.subarray(p+8,p+8+n)); p+=12+n; }
 const z=zlib.inflateSync(Buffer.concat(partes)), L=w*4, d=Buffer.alloc(L*h);
 for(let y=0;y<h;y++){ const f=z[y*(L+1)]; for(let i=0;i<L;i++){ const a=i>3?d[y*L+i-4]:0, c=y?d[(y-1)*L+i]:0, e=y&&i>3?d[(y-1)*L+i-4]:0, q=a+c-e, pa=Math.abs(q-a), pc=Math.abs(q-c), pe=Math.abs(q-e);
   d[y*L+i]=z[y*(L+1)+1+i]+[0,a,c,(a+c)>>1,pa<=pc&&pa<=pe?a:pc<=pe?c:e][f]; } }
 return {w,h,cor:(x,y)=>[...d.subarray((y*w+x)*4,(y*w+x)*4+4)].join()}; };

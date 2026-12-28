// Testes de onde os companheiros ficam na TELA, no Sitio 3D: fora da mira, longe da camera e sem um tapar o outro (sistemas/proto3d_gente.js).
// Mede o que o LM ve, nao so a distancia no chao: dois amigos longe um do outro ainda se empilham se estao na mesma linha do olhar. Uso: node testes/testar_companheiros.js [medir]
const fs=require('fs'),vm=require('vm'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','saida','jogo.html'),'utf8'), code=html.match(/<script>([\s\S]*)<\/script>/)[1];
const noop=()=>{};
const dadosDe=(w,h)=>{const d=new Uint8ClampedArray(w*h*4);for(let i=0;i<d.length;i+=16){d[i]=d[i+1]=d[i+2]=120;d[i+3]=255}return d};
const contexto=c=>new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),getImageData:(x,y,w,h)=>({data:dadosDe(w,h)}),putImageData:noop,measureText:t=>({width:t.length*9})},{get:(t,k)=>k in t?t[k]:noop,set:(t,k,v)=>{t[k]=v;return true}});
function el(id){const o={id,style:{},textContent:'',children:[],hidden:false,ouve:{},width:0,height:0,
 classList:{_s:new Set(),toggle(c,v){v===undefined?(this._s.has(c)?this._s.delete(c):this._s.add(c)):(v?this._s.add(c):this._s.delete(c))},add(c){this._s.add(c)},remove(c){this._s.delete(c)},contains(c){return this._s.has(c)}},
 addEventListener(e,f){(o.ouve[e]=o.ouve[e]||[]).push(f)},getBoundingClientRect:()=>({left:0,top:0,width:100,height:80}),setPointerCapture:noop,querySelector:()=>o.filho||(o.filho=el('filho')),
 appendChild(c){this.children.push(c)},get childElementCount(){return this.children.length}};
 o.getContext=()=>o.ctx||(o.ctx=contexto(o));Object.defineProperty(o,'innerHTML',{get(){return ''},set(v){o.children=[]}}); return o;}
const els={}, errs=[]; let quadros=[], relogio=0; const tocou=[], janela={};
const sandbox={console,Math,JSON,Date,Object,Array,Map,Set,Proxy,Promise,Float32Array,Uint32Array,Uint8Array,Uint8ClampedArray,setTimeout,clearInterval,setInterval:noop,
 document:{getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),createTextNode:t=>({textContent:t}),addEventListener:noop,documentElement:{requestFullscreen:null},body:el('body')},
 navigator:{}, screen:{}, performance:{now:()=>relogio}, requestAnimationFrame:f=>{quadros.push(f);return quadros.length}, cancelAnimationFrame:noop,
 Image:class{set src(v){this._s=v;this.width=v.length>0?832:0;this.height=64;setTimeout(()=>this.onload&&this.onload(),0)}}};
sandbox.window=sandbox; sandbox.innerWidth=915; sandbox.innerHeight=412; sandbox.devicePixelRatio=2.6; sandbox.addEventListener=(e,f)=>(janela[e]=janela[e]||[]).push(f); sandbox.removeEventListener=noop; sandbox.aoSom=e=>tocou.push(e);
vm.createContext(sandbox); vm.runInContext(code,sandbox);
const espera=ms=>new Promise(r=>setTimeout(r,ms));
const MEDIR=process.argv.includes('medir');
(async()=>{
 await espera(80);
 const J=sandbox.jogo, S3=J.sitio3d, ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)}, passo=async(n,ms=33)=>{for(let k=0;k<n;k++){relogio+=ms;const q=quadros;quadros=[];q.forEach(f=>f(relogio));await null;await null;await null}};
 quadros=[];S3.comecarProto3d({semPlaca:true});for(let i=0;i<800&&!(S3.E&&S3.E.intro&&quadros.length);i++)await espera(5); const E=S3.E,P=E.P; P.salta=1e9; for(let k=0;k<400&&E.intro;k++)await passo(1); E.tProximo=1e9;
 let s=7; const r=()=>(s=s*16807%2147483647)/2147483647, ang=a=>Math.atan2(Math.sin(a),Math.cos(a));
 // a caixa de alguem na tela, em unidades da lente (300). O desenho tem uns 1,1 de largura por 1,5 de altura
 const caixa=q=>{const c=P.cam,sy=Math.sin(c.yaw),cy=Math.cos(c.yaw),sp=Math.sin(c.pit),cp=Math.cos(c.pit),v=h=>{const a=q.x-c.x,b=(q.y||0)+h-c.y,d=q.z-c.z,f=a*sy+d*cy;return [a*cy-d*sy,b*cp-f*sp,f*cp+b*sp]},p=v(0),t=v(1.5); if(p[2]<0.3||t[2]<0.3)return null; const m=300/((p[2]+t[2])/2),x=p[0]*300/p[2]; return {x0:x-0.5*m,x1:x+0.5*m,y0:p[1]*300/p[2],y1:t[1]*300/t[2],f:p[2],m}};
 const naTela=b=>b&&b.x1>-240&&b.x0<240&&b.y1>-135&&b.y0<135, area=b=>Math.max(0,Math.min(b.x1,240)-Math.max(b.x0,-240))*Math.max(0,Math.min(b.y1,135)-Math.max(b.y0,-135)), cobre=(a,b)=>Math.max(0,Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0))*Math.max(0,Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0))/Math.min((a.x1-a.x0)*(a.y1-a.y0),(b.x1-b.x0)*(b.y1-b.y0));
 // um quadro: quem tapa a mira (perto), quem esta gigante, quem empilhou em quem, quem tapa o LM (de cima)
 const novo=()=>({n:0,mira:0,gigante:0,pilha:0,dentro:0,lm:0,alvo:0,seg:{mira:0,pilha:0,gigante:0},pior:{mira:0,pilha:0,gigante:0}});
 const olha=(M,z)=>{ const prim=E.k<0.5, A=E.amigos.filter(a=>!(a.alfa<0.35)&&!S3.tapado3d(E,a.x,a.z,P.cam.x,P.cam.z)||!prim).map(a=>[a,caixa(a)]).filter(([,b])=>naTela(b)); let mira=0,gig=0,pil=0,den=0,lm=0,alvo=0; const bl=prim?null:caixa(E.lm),bz=z&&caixa(z);
  for(const [a,b] of A){ if(prim&&b.x0<0&&b.x1>0&&b.f<7)mira=1; if(area(b)>480*270*(prim?0.16:0.2))gig=1; if(bl&&b.f<bl.f&&cobre(b,bl)>0.35)lm=1; if(bz&&naTela(bz)&&b.f<bz.f&&cobre(b,bz)>0.35)alvo=1; for(const [c,d] of A)if(a.id<c.id){if(cobre(b,d)>0.4)pil=1; if(Math.hypot(a.x-c.x,a.z-c.z)<0.8)den=1;} }
  M.n++; M.mira+=mira; M.gigante+=gig; M.pilha+=pil; M.dentro+=den; M.lm+=lm; M.alvo+=alvo; for(const [k,v] of [['mira',mira],['pilha',pil],['gigante',gig]]){M.seg[k]=v?M.seg[k]+0.033:0;M.pior[k]=Math.max(M.pior[k],M.seg[k]);} };
 const conta=M=>['mira','gigante','pilha','dentro','lm','alvo'].map(k=>k+' '+(M[k]/M.n*100).toFixed(1)+'%').join(', ')+' | mais longo: mira '+M.pior.mira.toFixed(1)+' s, pilha '+M.pior.pilha.toFixed(1)+' s, gigante '+M.pior.gigante.toFixed(1)+' s';
 const poe=(x,z,yaw)=>{E.lm.x=x;E.lm.z=z;E.lm.vel=0;E.yaw=E.yawA=E.lm.rumo=yaw;E.pit=E.pitA=0;E.stick=[0,0];E.infectados.length=0;E.tProximo=1e9;E.vida=1e9;E.rastro.length=0;for(let i=40;i>=0;i--)E.rastro.push({x:x-Math.sin(yaw)*0.22*i,z:z-Math.cos(yaw)*0.22*i});E.amigos.forEach((a,i)=>{const p=E.rastro[Math.max(0,40-20-i*4)];a.x=p.x+(i-1)*1.5;a.z=p.z;a.modo='quieto';a.porque='';a.vel=0;});};
 const lado=v=>{if((E.vista?1:0)!==v)S3.trocarVista3d();};
 // 1. parado olhando em volta: vira, olha 3 s, vira de novo. 2. andando pelo quintal virando a camera. 3. lutando
 async function olhaEmVolta(v){lado(v);poe(2,-6,3.1);await passo(90);const M=novo();for(let k=0;k<36;k++){const a=k%3===2?Math.PI:(r()*2-1)*2.2;for(let i=0;i<10;i++){E.yawA+=a/10;await passo(1);olha(M);}for(let i=0;i<80;i++){await passo(1);olha(M);}}return M;}
 async function anda(v){lado(v);poe(2,-6,3.1);await passo(90);const M=novo();let ax=0,az=1;for(let k=0;k<3000;k++){if(k%70===0){ax=r()*1.2-0.6;az=r()<0.2?0:0.4+r()*0.6;E.yawA+=(r()*2-1)*1.4;}const fora=E.lm.z>-3.5?Math.PI:E.lm.z<-11.5?0:E.lm.x>11?-Math.PI/2:E.lm.x<-9?Math.PI/2:null;if(fora!==null)E.yawA+=ang(fora-E.yawA)*0.12;E.stick=[ax,az];await passo(1);olha(M);}E.stick=[0,0];return M;}
 async function briga(v){const M=novo();lado(v);for(let k=0;k<10;k++){poe(2,-6.5,3.1);await passo(40);const a=E.yaw+(k%2?1:-1)*(k%5)*0.55,z=S3.nasceInfectado3d(E);z.x=E.lm.x+Math.sin(a)*8;z.z=E.lm.z+Math.cos(a)*8;z.vida=1e6;for(let i=0;i<170;i++){E.yawA+=ang(Math.atan2(z.x-E.lm.x,z.z-E.lm.z)-E.yawA)*0.2;if(i%45===10)E.stick=[r()<0.5?-0.8:0.8,-0.5];if(i%45===30)E.stick=[0,0];E.vida=1e9;E.caiu=0;await passo(1);if(i>25)olha(M,z);}}return M;}
 // 4. como no video do LM (24/12, 14:26): sobe a estrada, que tem cerca dos dois lados, para, vira pra tras, olha, volta a andar
 const estr=z=>3.2+0.1*z+14.8*Math.exp((z+10)/11)+4.5*Math.sin((z+10)*0.085)*(1-Math.exp((z+10)/12))*Math.exp((z+10)/160);
 async function estrada(v){lado(v);poe(estr(-13),-11,3.1);await passo(60);const M=novo();let z=-13,dir=-1;for(let k=0;k<16;k++){z=Math.max(-42,Math.min(-13,z+dir*(4+r()*5)));if(z<=-42||z>=-13)dir=-dir;for(let i=0;i<150&&Math.hypot(estr(z)-E.lm.x,z-E.lm.z)>0.5;i++){const zz=E.lm.z+Math.sign(z-E.lm.z)*Math.min(1.5,Math.abs(z-E.lm.z)),al=Math.atan2(estr(zz)-E.lm.x,zz-E.lm.z);E.yawA+=ang(al-E.yawA)*0.15;const d=ang(al-E.yaw);E.stick=[Math.sin(d),Math.cos(d)];await passo(1);olha(M);}
  E.stick=[0,0];for(const g of [r()<0.5?Math.PI:-Math.PI,(r()*2-1)*0.8,(r()*2-1)*1.5]){for(let i=0;i<10;i++){E.yawA+=g/10;await passo(1);olha(M);}for(let i=0;i<70;i++){await passo(1);olha(M);}}}return M;}
 // 5. o mapa inteiro, a pe
 async function mapa(v){lado(v);poe(2,-6,3.1);await passo(60);const M=novo();for(const [x,z] of [[2,-18],[-11,4],[0,8],[11,7],[14,-16],[-14,-12],[-20,-30],[4,-7],[-6.9,3.4],[0,3.4],[5,2],[7.3,-4],[-6,-6]]){for(let i=0;i<260&&Math.hypot(x-E.lm.x,z-E.lm.z)>0.6;i++){const p=S3.caminho3d?S3.caminho3d(E,E.lm,{x,z}):{x,z},al=Math.atan2(p.x-E.lm.x,p.z-E.lm.z);E.portas.portaA=E.portas.portaC=1;E.yawA+=ang(al-E.yawA)*0.15;const d=ang(al-E.yaw);E.stick=[Math.sin(d),Math.cos(d)];await passo(1);olha(M);}E.stick=[0,0];for(const g of [Math.PI,1.2,-2]){for(let i=0;i<10;i++){E.yawA+=g/10;await passo(1);olha(M);}for(let i=0;i<60;i++){await passo(1);olha(M);}}}return M;}
 // 6. sorteio pelo quintal, pelo campo e pela estrada: o LM parado encara um amigo que esta perto. Quanto tempo ele fica na frente? (so conta depois de 1,6 s, que e reagir e dar uns passos)
 async function encara(v){lado(v);const M=novo();for(let k=0;k<70;k++){let x,z;do{if(k%3){x=r()*44-22;z=r()*40-32;}else{z=-14-r()*26;x=estr(z)+r()*2-1;}}while(S3.bate3d(E,x,z,0.4)||S3.naCasa3d(x,z));poe(x,z,r()*6.28);const a0=r()*6.28;E.amigos.forEach((a,i)=>{for(let q=0;q<40;q++){const g=a0+(i?r()*2.4-1.2:0),d=i?2.5+r()*4:2.2+r()*2,X=x+Math.sin(g)*d,Z=z+Math.cos(g)*d;if(!S3.bate3d(E,X,Z,0.3)&&!E.amigos.some((b,j)=>j<i&&Math.hypot(b.x-X,b.z-Z)<1)){a.x=X;a.z=Z;return;}}});E.yaw=E.yawA=Math.atan2(E.amigos[0].x-x,E.amigos[0].z-z);for(let i=0;i<150;i++){await passo(1);if(i>48)olha(M);}for(const q in M.seg)M.seg[q]=0;}return M;}
 const R={}; for(const [n,f] of [['parado olhando em volta',olhaEmVolta],['andando',anda],['lutando',briga],['na estrada, entre as cercas',estrada],['pelo mapa e na casa',mapa],['parado encarando eles',encara]])for(const v of [0,1]){const M=R[n+v]=await f(v);console.log('    '+(n+(v?', de cima':', primeira pessoa')).padEnd(42)+conta(M));}
 if(MEDIR)process.exit(0);
 const pc=(k,q)=>R[k][q]/R[k].n*100, prim=Object.keys(R).filter(k=>k.endsWith('0')), cima=Object.keys(R).filter(k=>k.endsWith('1')), t=x=>x.toFixed(1);
 ok(pc('parado encarando eles0','mira')<1&&R['parado encarando eles0'].pior.mira<1,'o LM parado encara um amigo de perto: ele sai da mira sozinho ('+t(pc('parado encarando eles0','mira'))+'% do tempo depois de 1,6 s; antes, 8,9%)');
 ok(prim.every(k=>pc(k,'mira')<6&&R[k].pior.mira<1.5),'primeira pessoa: ninguem mora na mira ('+prim.map(k=>t(pc(k,'mira'))+'% ate '+t(R[k].pior.mira)+' s')+')');
 ok(prim.every(k=>pc(k,'pilha')<3&&R[k].pior.pilha<1.6),'nem um na frente do outro na tela ('+prim.map(k=>t(pc(k,'pilha'))+'% ate '+t(R[k].pior.pilha)+' s')+'; antes, 14,7% e 5,5 s)');
 ok(prim.every(k=>pc(k,'gigante')<1),'nem gigante na cara da camera ('+prim.map(k=>t(pc(k,'gigante'))+'%')+')');
 ok(Object.keys(R).every(k=>pc(k,'dentro')<1),'ninguem entra dentro de ninguem ('+Object.keys(R).map(k=>t(pc(k,'dentro')))+')');
 ok(cima.every(k=>pc(k,'lm')<1&&pc(k,'alvo')<1&&pc(k,'pilha')<1.5&&pc(k,'gigante')<1),'de cima: nao tapam o LM, o infectado, nem um ao outro');
 // e so por estar no lugar bom ele fica quieto: parado o LM, param todos (senao vira formiga)
 lado(0); poe(2,-6,3.1); await passo(200); let mexeu=0; for(let k=0;k<600;k++){await passo(1);if(E.amigos.some(a=>a.vel>0))mexeu++;} ok(!mexeu,'o LM quieto 20 s: ninguem fica se ajeitando ('+mexeu+')');
 console.log(errs.length?'FALHAS: '+errs.length:'tudo certo'); process.exit(errs.length?1:0);
})().catch(e=>{console.log('FALHA erro',e);process.exit(1)});

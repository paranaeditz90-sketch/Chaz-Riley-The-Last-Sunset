// Testes de como os companheiros e os moradores se mexem: ninguem treme (vira pra la e pra ca), ninguem fica um dentro do outro, ninguem entra em parede.
// Uso: node testes/testar_ia.js [quantas sementes]   (VER=1 mostra o que aconteceu em cada caso)
// Nasceu dos videos que o LM mandou em 23/12/2026: Chaz dentro do mercado, a Frankie e Rilley tremendo um em cima do outro.
const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(process.env.JOGO||require('path').join(__dirname,'..','saida','jogo.html'),'utf8');
const code=html.match(/<script>([\s\S]*)<\/script>/)[1];
let semente=1; Math.random=()=>{ semente=(semente*1664525+1013904223)>>>0; return semente/4294967296; };
const noop=()=>{};
const imagem=(l,a)=>({width:l,height:a,data:new Uint8ClampedArray(Math.max(1,l|0)*Math.max(1,a|0)*4)});
const ctxProxy=()=>new Proxy({createImageData:imagem,getImageData:(x,y,l,a)=>imagem(l,a)}, {get:(t,k)=>k in t?t[k]:noop, set:(t,k,v)=>{t[k]=v;return true}});
function el(id){const o={id,style:{},textContent:'',children:[],
 classList:{_s:new Set(),toggle(c,v){v===undefined?(this._s.has(c)?this._s.delete(c):this._s.add(c)):(v?this._s.add(c):this._s.delete(c))},add(...c){c.forEach(x=>this._s.add(x))},remove(...c){c.forEach(x=>this._s.delete(x))},contains(c){return this._s.has(c)}},
 addEventListener:noop,getBoundingClientRect:()=>({left:0,top:0,width:100,height:80}),setPointerCapture:noop,getContext:ctxProxy,width:0,height:0,
 appendChild(c){this.children.push(c)},get childElementCount(){return this.children.length}};
 Object.defineProperty(o,'innerHTML',{get(){return ''},set(v){o.children=[]}}); return o;}
const els={}, errs=[];
const sandbox={console,Math,JSON,Date,Object,Array,Map,Set,Proxy,setTimeout,clearInterval,setInterval,clearTimeout,
 document:{getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),createTextNode:t=>({t}),addEventListener:noop,documentElement:{requestFullscreen:null},body:el('body')},
 navigator:{}, screen:{}, performance:{now:()=>0}, requestAnimationFrame:noop,
 Image:class{set src(v){this._s=v;this.width=v.length>0?832:0;this.height=64;setTimeout(()=>this.onload&&this.onload(),0)}}};
sandbox.window=sandbox; sandbox.innerWidth=915; sandbox.innerHeight=412; sandbox.devicePixelRatio=2.625; sandbox.addEventListener=noop;
vm.createContext(sandbox); vm.runInContext(code,sandbox);
const espera=ms=>new Promise(r=>setTimeout(r,ms)), N=+(process.argv[2]||4), VER=!!process.env.VER, dt=1/60;

setTimeout(async ()=>{
 const J=sandbox.jogo, M=J.mundo, E=J.ent;
 const ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
 const mao=()=>({dir:0,ate:0});   // quem joga: para, anda, vira, corre, pula. Sorteado, mas igual pra mesma semente
 function joga(h,t,parado){ if(t>=h.ate){ const r=Math.random(); h.dir=r<parado?0:Math.random()<.5?-1:1; h.corre=Math.random()<.4; h.ate=t+(h.dir?.3+Math.random()*2.6:1+Math.random()*4.5); if(Math.random()<.12) h.pula=true; } E.dirT=h.dir>0; E.esqT=h.dir<0; E.corre=E.correr=!!h.corre; if(h.pula){ h.pula=false; if(J.pers[J.atual].noChao) J.pers[J.atual].vy=-230; } }
 // os limites sao de olho: 5 viradas em 3 s, 5 idas e vindas em 6 s no mesmo pedaco 2,2 s um dentro do outro. Na luta so conta virar, e o limite e 7: levar golpe dos dois lados vira mesmo
 // olha cada um a cada passo e guarda o que fica feio de ver
 const luta=a=>a.faz==='lutar'||(a.faz==='tratar'&&!!a.e.ia.foge);
 function vigia(){ const V={}, P={}, R={treme:[],junto:[],parede:[]};
  R.passo=(t,atores,naParede)=>{
   for(const a of atores){ const v=V[a.id]||(V[a.id]={olha:a.olha,viras:[],x:a.x,sent:0,ref:a.x,idas:[]});
    if(a.olha!==v.olha){ v.olha=a.olha; v.viras.push(t); v.viras=v.viras.filter(q=>t-q<3); if(v.viras.length>=(luta(a)?7:5)&&!(t-v.avisou<3)){ v.avisou=t; R.treme.push(a.id+' vira '+v.viras.length+'x em 3 s ('+Math.round(t)+' s, '+Math.round(a.x)+', '+a.faz+')'); } }
    // vai e volta no mesmo lugar: anda 6 px pra um lado, 6 pro outro, sem sair do lugar
    const d=a.x-v.ref; if(Math.abs(d)>6){ const s=Math.sign(d); if(v.sent&&s!==v.sent&&!luta(a)) v.idas.push([t,a.x]); v.sent=s; v.ref=a.x; } else if(v.sent&&Math.sign(d)===v.sent) v.ref=a.x;
    v.idas=v.idas.filter(([q,x])=>t-q<6&&Math.abs(x-a.x)<70); if(v.idas.length>=5&&!(t-v.avisou2<6)){ v.avisou2=t; R.treme.push(a.id+' vai e volta '+v.idas.length+'x em 6 s ('+Math.round(t)+' s, '+Math.round(a.x)+', '+a.faz+')'); }
    a.parado=Math.abs(a.x-v.x)<.05; v.x=a.x; const w=naParede&&naParede(a); if(w&&!(t-v.avisou3<5)){ v.avisou3=t; R.parede.push(a.id+' '+w+' ('+Math.round(t)+' s, '+a.faz+')'); } }
   for(let i=0;i<atores.length;i++) for(let j=i+1;j<atores.length;j++){ const a=atores[i], b=atores[j], k=a.id+'+'+b.id; if(a.parado&&b.parado&&!luta(a)&&!luta(b)&&Math.abs(a.x-b.x)<(a.meio||15)&&Math.abs(a.y-b.y)<5){ P[k]=(P[k]||0)+dt; if(P[k]>2.2&&!P[k+'!']){ P[k+'!']=1; R.junto.push(k+' a '+Math.round(Math.abs(a.x-b.x))+' px ('+Math.round(t)+' s, '+Math.round(a.x)+', '+a.faz+' e '+b.faz+')'); } } else { P[k]=0; P[k+'!']=0; } } };
  return R; }
 const amigos=()=>J.pers.filter((e,i)=>i!==J.atual&&!e.virou&&!((J.saude[e.id]||{}).morto>0)).map(e=>({id:e.id,x:e.x+e.w/2,y:e.y+e.h,olha:e.olha,e,faz:e.ia?e.ia.faz:'-'}));
 const eu=()=>{ const e=J.pers[J.atual]; return {id:'(voce)',x:e.x+e.w/2,y:e.y+e.h,olha:1,e,faz:'joga'}; };
 const T=16, dentro=a=>{ const e=a.e, y0=Math.floor((e.y+3)/T), y1=Math.floor((e.y+e.h-3)/T), x0=Math.floor((e.x+2)/T), x1=Math.floor((e.x+e.w-2)/T); for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) if(J.solido(x,y)) return 'dentro do bloco '+x+','+y; return null; };
 // as portas de verdade: so nelas alguem passa da linha da parede (dados/mundo.json, portas)
 const DM=J.DADOS.mundo.dados, naParede=a=>{ const q=a.q; if(!q||q.prof>=-9.6||q.alt>4) return null; const P=(DM.portas||[]).find(p=>(!p.idade||p.idade.includes(M.tempo==='antes'?0:3))&&q.u>=p.de&&q.u<=p.ate&&(!p.quem||p.quem.includes(q.id))); return P?null:'passa da parede em u '+Math.round(q.u)+', fundo '+q.prof.toFixed(1); };
 const gente=()=>M.gente.filter(q=>!(q.some>0)&&!q.morto&&q.id!==J.pers[J.atual].id).map(q=>({id:q.id,x:560+q.u,y:256+q.prof,olha:q.olha,q,faz:q.plano?q.plano.nome+q.plano.i:q.papo?'papo':'-',meio:13}));
 const conta=(nome,l)=>{ const n=(k)=>l.reduce((s,R)=>s+R[k].length,0), ex=k=>l.flatMap(R=>R[k]).slice(0,VER?40:3).join(' | '); ok(!n('treme'),nome+': ninguem treme no lugar ('+n('treme')+(n('treme')?': '+ex('treme'):'')+')'); ok(!n('junto'),nome+': ninguem para um dentro do outro ('+n('junto')+(n('junto')?': '+ex('junto'):'')+')'); ok(!n('parede'),nome+': ninguem dentro da parede ('+n('parede')+(n('parede')?': '+ex('parede'):'')+')'); };

 const so=process.env.SO; const caso=async (nome,comeca,quem,seg,parado,onde,par)=>{ if(so&&!nome.includes(so)) return; const l=[]; for(let s=1;s<=N;s++){ semente=s*7919; await comeca(s); const R=vigia(), h=mao(); let ult=null; for(let k=0;k<seg*60;k++){ const t=k*dt; if(onde&&k%60===0) onde(t,h); joga(h,t,parado); J.atualizar(dt); if(k%120===0) J.desenhar(); R.passo(t,quem(),par); } E.dirT=E.esqT=false; l.push(R); } conta(nome,l); };
 const mundo=t=>async s=>{ J.comecarMundo(t); await espera(20); M.hora=7+s%10; };
 const vai=u=>{ const e=J.pers[J.atual]; e.x=560+u-e.w/2; e.vx=0; };
 await caso('depois, passeando',mundo('depois3'),()=>amigos().concat(eu()),150,.55,null,dentro);
 await caso('depois, nas pontas da rua',mundo('depois3'),()=>amigos().concat(eu()),120,.7,(t)=>{ if(Math.round(t)%40===1) vai([-52,2130,350,1392][Math.floor(t/40)%4]); },dentro);
 await caso('depois, os moradores',mundo('depois3'),gente,200,.8,null,naParede);
 await caso('antes, os moradores',mundo('antes'),gente,240,.8,null,naParede);
 J.sairMundo&&J.sairMundo();
 await caso('fase de teste',async()=>{ J.comecarTeste(); J.ligarCompanheiros(true); J.zumbis.length=0; },()=>amigos().concat(eu()),120,.5,()=>{ J.zumbis.length=0; },dentro);
 await caso('fase de teste, com infectados',async()=>{ J.comecarTeste(); J.ligarCompanheiros(true); },()=>amigos(),120,.5,null,dentro);
 await caso('missao',async()=>{ J.comecarMissao('medio'); },()=>amigos(),120,.5,null,dentro);
 console.log(errs.length?'\n'+errs.length+' FALHA(S)':'\nTUDO OK'); process.exit(errs.length?1:0);
},300);
process.on('unhandledRejection',e=>{ console.log('FALHA '+(e&&e.stack||e)); process.exit(1); });

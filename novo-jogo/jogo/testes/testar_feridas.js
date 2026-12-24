// Testes das feridas no corpo e da dor que continua em toda acao (corpo_mapa.js, sangue.js, sofrer.js). Uso: node testes/testar_feridas.js
const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(require('path').join(__dirname,'..','saida','jogo.html'),'utf8');
const code=html.match(/<script>([\s\S]*)<\/script>/)[1];
const noop=()=>{};
const desenhos=[]; let gravando=false; const gravar=(...a)=>{ if(gravando) desenhos.push(a); };   // drawImage gravado pros testes de rosto
const ctxProxy=()=>new Proxy({}, {get:(t,k)=>k in t?t[k]:(k==='drawImage'?gravar:noop), set:(t,k,v)=>{t[k]=v;return true}});
function el(id){const o={id,style:{},textContent:'',innerHTML:'',children:[],
 classList:{_s:new Set(),toggle(c,v){v===undefined?(this._s.has(c)?this._s.delete(c):this._s.add(c)):(v?this._s.add(c):this._s.delete(c))},add(c){this._s.add(c)},remove(c){this._s.delete(c)},contains(c){return this._s.has(c)}},
 addEventListener:noop,getBoundingClientRect:()=>({left:0,top:id==='fala'?250:0,width:100,height:id==='controles'?130:80}),setPointerCapture:noop,getContext:ctxProxy,width:0,height:0,
 appendChild(c){this.children.push(c)},get childElementCount(){return this.children.length}};
 Object.defineProperty(o,'innerHTML',{get(){return ''},set(v){o.children=[]}}); return o;}
const els={};
const errs=[];
const sandbox={console,Math,JSON,Date,Object,Array,Map,Set,Proxy,setTimeout,clearInterval,setInterval,
 document:{getElementById:id=>els[id]||(els[id]=el(id)),createElement:()=>el('c'),createTextNode:t=>({t}),addEventListener:noop,documentElement:{requestFullscreen:null},body:el('body')},
 navigator:{}, screen:{}, performance:{now:()=>0}, requestAnimationFrame:noop,
 Image:class{set src(v){this._s=v;this.width=v.length>0?832:0;this.height=64;setTimeout(()=>this.onload&&this.onload(),0)}}};
sandbox.window=sandbox; sandbox.innerWidth=915; sandbox.innerHeight=412; sandbox.devicePixelRatio=2.625; sandbox.addEventListener=noop;
const sonsTocados=[]; sandbox.aoSom=(e)=>sonsTocados.push(e);
vm.createContext(sandbox);
vm.runInContext(code,sandbox);
setTimeout(()=>{
 const J=sandbox.jogo, P=J.pers, E=J.ent, dt=1/120, Z=J.DADOS.zumbis, SV=Z.sobrevivencia, INF=SV.infeccao;
 const ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
 const seg=(s,f)=>{for(let i=0;i<Math.round(s*120);i++){f&&f(i);J.atualizar(dt);}};
 const solt=()=>{E.dirT=E.esqT=E.puloT=E.correrT=false;};
 const evs=()=>J.montarEstado().eventos;
 seg(5); J.desenhar(); if(J.cenaAtiva()) J.sairDaCena(true); seg(0.3);
 J.ligarZumbis(false);
 seg(5); J.desenhar(); if(J.cenaAtiva()) J.sairDaCena(true); seg(0.3); J.ligarZumbis(false);
 const c=P[0], C=J.corpo, D=J.DADOS, mapa=D.corpoMapa;
 const ferida=(parte,curativo)=>({parte,tipo:'arranhao',t:3,cura:1e9,curativo:!!curativo,tCura:0,dps:0,ate:0,ox:0,oy:0});
 const ferir=(...fs)=>{ const s=J.saudeDe(c); s.vida=80; s.feridas=fs; s.adrenalina=0; s.reacaoT=0; c.acao=null; c.emocao='neutro'; J.dor.pausa=0; seg(0.05); };
 // ---- o mapa cobre todas as folhas em que da pra ver o personagem ----
 const faltam=[]; for(const id of ['chaz','rilley','frankie','lm']) for(const n of ['Parado','ParadoArma1','ParadoArma2','Andar','AndarArma1','AndarArma2','Correr','CorrerArma1','CorrerArma2','Manca','Dor','Cansado','Curativo','Bote','BoteFrente','BoteGolpe'].concat(id==='lm'?[]:['Pulo','PuloArma1','PuloArma2','Pegar','Queda','Luta'])) if(!mapa.folhas[id+n]) faltam.push(id+n);
 ok(!faltam.length,'toda folha tem o mapa do corpo '+faltam);
 const quadros=D.personagens.jogaveis.chaz; ok(mapa.folhas.chazParado.length===quadros.quadrosParado&&mapa.folhas.chazAndar.length===quadros.quadrosAndar,'um mapa por quadro');
 // ---- a ferida cai sempre em pelo do membro certo ----
 let fora=0, n=0; for(const nome in mapa.folhas) if(!/BoteFrente|Arma/.test(nome)) mapa.folhas[nome].forEach((_,q)=>{ const K=C.campoDe(nome,q); for(const parte of ['braco','perna','tronco','pescoco','ombro']){ const a=C.ancoraFerida(K,ferida(parte)); if(!a) continue; n++; if(K.m[a[1]*K.w+a[0]]!==(parte==='braco'||parte==='ombro'?1:3)) fora++; } });
 ok(n>1500&&!fora,'ferida sempre em cima do membro ('+n+' casos)');
 const semBraco=Object.keys(mapa.folhas).filter(k=>/(Parado|Andar|Correr|Pulo|Pegar|Manca|Dor|Luta)$/.test(k)).filter(k=>mapa.folhas[k].some((_,q)=>!C.ancoraFerida(C.campoDe(k,q),ferida('braco'))));
 ok(!semBraco.length,'a ferida do braco aparece em toda pose de pe '+semBraco);
 // ---- de onde pinga: espelha junto ----
 ferir(ferida('braco')); c.olha=1; J.desenhar(); const d=C.posFerida(c,c&&J.saude.chaz.feridas[0]).x-c.x-c.w/2; c.olha=-1; J.desenhar(); const e=C.posFerida(c,J.saude.chaz.feridas[0]).x-c.x-c.w/2; c.olha=1;
 ok(Math.abs(d+e+1)<=1,'virado pro outro lado a ferida espelha ('+d+', '+e+')');
 // ---- dor ----
 delete J.saude.chaz; seg(0.05); ok(C.nivelDor(c)===0&&C.caraDeDor('chaz','neutro')===null&&C.curvarDeDor(c,null,'parado',0)===null&&C.ritmoRecarga(c)===1,'saudavel: nada muda');
 ferir(ferida('braco')); const aberta=C.nivelDor(c), ritmo=C.ritmoRecarga(c); ok(aberta===2&&C.caraDeDor('chaz','neutro')&&C.curvarDeDor(c,null,'parado',0),'ferida aberta: careta e corpo curvado');
 ferir(ferida('braco',true)); ok(C.nivelDor(c)===1&&C.nivelDor(c)<aberta,'com curativo doi menos');
 const recarrega=()=>{ J.arma.cartuchos=0; J.arma.espera=0; J.arma.recarregando=false; J.comecarRecarga(); let t=0; while(J.arma.cartuchos<3&&t<20){ J.atualizar(dt); t+=dt; } return t; };
 delete J.saude.chaz; seg(0.05); const t0=recarrega(); ferir(ferida('braco',true)); const t1=recarrega(); ferir(ferida('braco')); const t2=recarrega();
 ok(t2>t1&&t1>t0&&t2<t0*2.2,'recarga: sao '+t0.toFixed(2)+' s, enfaixado '+t1.toFixed(2)+' s, aberto '+t2.toFixed(2)+' s');
 ferir(ferida('braco')); C.sofrendo(c).careta=0; J.arma.cartuchos=3; J.arma.recarregando=false; J.arma.espera=0; seg(0.05); J.atirar(); seg(0.02); ok(C.sofrendo(c).careta>0,'atirar com o braco aberto doi');
 // ---- guardado: parado com a mesma ferida nao monta quadro novo sem parar ----
 for(const p of P){ p.respingo=0; if(p!==c) delete J.saude[p.id]; } J.saude.chaz.feridas[0].t=9; C.quadrosFeridos.clear(); for(let i=0;i<1800;i++){ J.atualizar(dt); J.desenhar(); } const g=C.quadrosFeridos.size; for(let i=0;i<600;i++){ J.atualizar(dt); J.desenhar(); }
 ok(g<220&&C.quadrosFeridos.size-g<14,'quadros machucados ficam guardados ('+g+', '+C.quadrosFeridos.size+')');
 J.comecarCena('elevador'); ok(C.nivelDor(c)===0&&C.caraDeDor('chaz','neutro')===null,'cena com roteiro nao muda'); J.sairDaCena(true);
 console.log(errs.length?'FALHAS: '+errs.length:'TUDO OK'); process.exit(errs.length?1:0);
},300);

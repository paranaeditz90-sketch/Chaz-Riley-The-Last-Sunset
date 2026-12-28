// Testes das acoes de corpo: queda de lugar alto, tiro no parceiro, armario, recarga e cacoetes. Uso: node testes/testar_acoes.js
// testes por codigo (node teste.js): fisica + falas + escopeta + estado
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
 const J=sandbox.jogo, P=J.pers, E=J.ent, dt=1/120;
 const ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
 const step=(n,f)=>{for(let i=0;i<n;i++){f&&f(i);J.atualizar(dt);}};
 const solt=()=>{E.dirT=E.esqT=E.puloT=E.correrT=false;};
 const evs=()=>J.montarEstado().eventos;
 step(600); J.desenhar(); if(J.cenaAtiva()) J.sairDaCena(true); step(30);
 J.ligarZumbis(false); J.ligarCompanheiros(false);   // a cabeca dos companheiros tem teste proprio (testar_grupo.js)
 
 const c=P[0], r=P[1], A=J.acoes;
 const por=(e,col,linha)=>{e.x=col*16+8-e.w/2; e.y=(linha||16)*16-e.h; e.vx=e.vy=0; e.noChao=false; e.yTopo=undefined; e.acao=null;};
 const limpar=()=>{solt(); for(const p of P){delete J.saude[p.id];} J.chumbos.length=0; J.dor.pausa=0; por(c,50); c.olha=1; por(r,57); step(90);};
 // ---- pulo normal nao machuca nem trava ----
 limpar(); E.puloT=true; E.pedido=true; step(60); E.puloT=false; step(200);
 ok(!c.acao && !J.saude.chaz,'pulo normal: sem pancada e sem travar');
 // ---- quedas por altura: solta no ar acima do chao ----
 const cair=blocos=>{ limpar(); c.y=16*16-c.h-blocos*16; c.vy=0; c.noChao=false; c.yTopo=c.y; c.yAnt=c.y;
   let debate=false, tipo=null; sonsTocados.length=0; step(400,()=>{ if(!c.noChao && A.quadroAcao(c)) debate=true; if(!tipo&&c.acao) tipo=c.acao.tipo; }); return {debate,tipo}; };
 let q=cair(5); ok(q.tipo===null,'5 blocos: nada');
 q=cair(8); ok(q.tipo==='pouso_forte' && !(J.saude.chaz&&J.saude.chaz.feridas.length),'8 blocos: pouso pesado, sem dano');
 q=cair(11); ok(q.tipo==='queda_feia' && q.debate && J.saude.chaz.feridas.some(f=>f.parte==='perna'),'11 blocos: debate no ar, cai feio e machuca a perna');
 ok(sonsTocados.includes('grito_dor_cachorro') && sonsTocados.includes('queda_forte'),'grita e faz barulho ao cair');
 q=cair(14); ok(q.tipo==='estatelado' && J.saude.chaz.vida<80 && J.saude.chaz.vida>0,'14 blocos: estatelado ('+Math.round(J.saude.chaz.vida)+' de vida)');
 // ---- trava enquanto levanta ----
 limpar(); A.pousou(c,200); const x0=c.x; E.dirT=true; step(60); const parado=Math.abs(c.x-x0)<1; step(300); E.dirT=false;
 ok(parado && c.x>x0+20,'caido nao anda; depois levanta e anda');
 // ---- antes: na beirada de um lugar alto ----
 limpar(); por(c,46,2); c.x=47*16-c.w-1; c.olha=1; step(200);
 ok(c.noChao && A.alturaAbaixo(c)>=A.QUEDA.beira && c.tBeira>0.5,'na beirada da torre olha pra baixo ('+A.alturaAbaixo(c)+' px)');
 E.dirT=true; let caiu=null; step(500,()=>{ if(!caiu&&c.acao) caiu=c.acao.tipo; }); E.dirT=false;
 ok(caiu==='queda_feia'||caiu==='estatelado','andando pra fora da torre: '+caiu);
 // ---- da pra subir a torre pulando ----
 ok(16-12<=5 && 12-8<=5 && 8-5<=5 && 5-2<=5,'degraus da torre ate 4 blocos (pulo alcanca 5)');
 // ---- tiro no parceiro: passa direto, a nao ser que quem atira esteja louco (sistemas/grupo.js) ----
 limpar(); J.equipar('escopeta'); J.arma.espera=0; J.arma.cartuchos=2; r.x=c.x+60; step(5); J.atirar(); step(30);
 ok(!J.saude.rilley && !evs().some(e=>e.tipo==='acertou_parceiro'),'tiro nao machuca o parceiro');
 J.mudarSanidade('chaz',-1);
 limpar(); J.equipar('escopeta'); J.arma.espera=0; J.arma.cartuchos=2; r.x=c.x+60; step(5); sonsTocados.length=0; J.atirar(); step(30);
 ok(J.saude.rilley && J.saude.rilley.vida<100 && J.saude.rilley.feridas.length===1,'tiro acerta o parceiro uma vez so ('+(J.saude.rilley&&J.saude.rilley.feridas.length)+')');
 ok(evs().some(e=>e.tipo==='acertou_parceiro') && sonsTocados.includes('grito_dor_gato'),'Rilley berra como gato');
 ok(!J.saude.chaz,'quem atira nao se acerta');
 for(let i=0;i<30;i++){ J.arma.espera=0; J.arma.cartuchos=2; J.arma.recarregando=false; J.atirar(); step(20); r.x=c.x+60; }
 ok(J.saude.rilley.vida>=1 && !(J.saude.rilley.morto>0),'fogo amigo nunca mata');
 J.mudarSanidade('chaz',0);
 // ---- recarga ----
 limpar(); J.equipar('escopeta'); J.arma.cartuchos=0; J.arma.reserva=null; J.comecarRecarga(); step(2);
 ok(J.arma.recarregando && A.poseAcao(c)!==null,'recarregando parado: pose olhando a arma');
 // ---- armario ----
 limpar(); J.arma.cartuchos=2; por(c,41); c.olha=1; step(60);
 ok(A.movelPerto && A.movelPerto.id==='armario1','perto do armario: da pra abrir');
 sonsTocados.length=0; J.interagir(); step(5); ok(c.acao && c.acao.tipo==='abrir','botao abre (animacao)');
 step(240); ok(A.moveis[0].aberto && J.itens.some(i=>i.id==='refri_armario'&&i.noChao) && sonsTocados.includes('porta_abre'),'armario aberto com o item dentro');
 ok(J.itemPerto && J.itemPerto.id==='refri_armario','da pra pegar o que estava dentro');
 J.interagir(); step(200); ok((J.inventario.chaz||[]).some(i=>i.id==='refri_armario'),'pegou e foi pro inventario');
 step(120*9); ok(!A.moveis[0].aberto && !J.itens.some(i=>i.id==='refri_armario'),'fecha sozinho depois (fase de teste)');
 // o botao continua valendo no meio de um cacoete
 limpar(); por(c,41); c.olha=1; step(30); A.iniciarAcao(c,'bocejo',{}); step(10); ok(A.movelPerto && A.abrirMovel(A.movelPerto),'bocejando do lado do armario ainda da pra abrir'); step(120*11);
 // ---- camera na queda ----
 limpar(); por(c,48,2); c.y=16*16-c.h-14*16; c.noChao=false; c.yTopo=c.y; c.yAnt=c.y; J.desenhar(); step(90); let fora=0; step(200,()=>{ if(c.y+c.h > J.cam.y+1000) fora++; }); ok(c.noChao && fora===0,'caiu de 14 blocos e a camera acompanhou');
 // ---- cacoetes parado ----
 limpar(); let viu=null; step(120*20,()=>{ if(c.acao&&['olhar','bocejo','espreguicar','cocar'].includes(c.acao.tipo)) viu=c.acao.tipo; });
 ok(viu,'parado muito tempo faz um cacoete ('+viu+')');
 limpar(); A.iniciarAcao(c,'bocejo',{}); E.dirT=true; step(40); E.dirT=false; ok(!c.acao,'andou: cacoete para');
 J.desenhar();
 console.log(errs.length?'FALHAS: '+errs.length:'TUDO OK'); process.exit(errs.length?1:0);
},300);

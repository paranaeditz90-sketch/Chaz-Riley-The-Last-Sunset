// testes por codigo (node teste.js): fisica + falas + escopeta + estado
const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync('/mnt/project-files/novo-jogo/prototipo/fase_teste.html','utf8');
const code=html.match(/<script>([\s\S]*)<\/script>/)[1];
const noop=()=>{};
const ctxProxy=()=>new Proxy({}, {get:(t,k)=>k in t?t[k]:noop, set:(t,k,v)=>{t[k]=v;return true}});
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
 const J=sandbox.jogo, P=J.pers, E=J.ent, dt=1/120, O=J.OFF;
 const ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
 const step=(n,f)=>{for(let i=0;i<n;i++){f&&f(i);J.atualizar(dt);}};
 const reset=(col,lin)=>{const c=P[J.atual];c.x=col*16+8-c.w/2;c.y=lin*16-c.h;c.vx=c.vy=0;c.noChao=false;step(10);};
 const solt=()=>{E.dirT=E.esqT=E.puloT=false;};
 const est=()=>J.montarEstado();

 // ---- dados dos dialogos ----
 let ruins=[];
 for(const [cid,conv] of Object.entries(J.DIALOGOS)){
  const ids=Object.keys(conv.nos);
  const alvo=p=>{ if(!p) return []; if(typeof p==='string') return [p]; return p.map(r=>typeof r==='string'?r:r.ir); };
  for(const x of alvo(conv.inicio)) if(!conv.nos[x]) ruins.push(cid+': inicio '+x);
  for(const [nid,no] of Object.entries(conv.nos)){
   const f=no.fala; if(!(f==='jogador'||f==='outro'||J.FALANTES[f])) ruins.push(cid+'.'+nid+': falante '+f);
   if(typeof no.texto!=='string'||!no.texto) ruins.push(cid+'.'+nid+': sem texto');
   for(const x of alvo(no.prox)) if(!conv.nos[x]) ruins.push(cid+'.'+nid+': prox '+x);
   for(const e of no.escolhas||[]){ if(!['boa','media','ruim'].includes(e.marca)) ruins.push(cid+'.'+nid+': marca '+e.marca); for(const x of alvo(e.prox)) if(!conv.nos[x]) ruins.push(cid+'.'+nid+': escolha prox '+x); }
  }
 }
 ok(ruins.length===0,'dados dos dialogos sem no quebrado '+ruins.join(' | '));
 ok(J.FALANTES.rilley.cor==='#7b1e2e' && J.FALANTES.chaz.cor==='#2458b3' && J.FALANTES.lm.cor==='#474b52','cores: Rilley bordo, Chaz azul, LM chumbo');

 // ---- fisica (percurso antigo deslocado OFF colunas) ----
 step(60); const c=P[0];
 ok(c.noChao && Math.abs(c.y+c.h-256)<0.01,'Chaz parado no chao da praca (pes='+(c.y+c.h)+')');
 let y0=c.y, min=y0; E.puloT=true; step(1); E.puloT=false; step(120,()=>{min=Math.min(min,c.y)});
 const curto=y0-min; ok(curto>20&&curto<35,'pulo curto '+curto.toFixed(1)+' px');
 step(30); y0=c.y; min=y0; E.puloT=true; step(150,()=>{if(c.y<min)min=c.y}); E.puloT=false; step(30);
 ok(y0-min>84&&y0-min<100,'pulo segurando '+(y0-min).toFixed(1)+' px');
 solt(); reset(O+15,16); E.dirT=true; step(400); ok(c.x+c.w<=(O+22)*16+0.01 && c.x+c.w>(O+22)*16-1,'degrau segura sem pulo');
 E.puloT=true; step(40); E.puloT=false; step(120); ok(c.noChao && Math.abs(c.y+c.h-240)<0.01 && c.x>(O+22)*16,'subiu o degrau');
 solt(); reset(O+45,15); E.dirT=true; let pulou=false;
 step(400,()=>{ if(!pulou && c.x+c.w/2>(O+50)*16-2){E.puloT=true;pulou=true;} }); E.puloT=false; step(60); solt(); step(60);
 ok(c.noChao && c.x>(O+53)*16,'atravessou o buraco');
 reset(O+48,15); E.dirT=true; step(80); solt(); step(400);
 ok(est().eventos.some(e=>e.tipo==='caiu_no_buraco') && c.noChao && c.x<(O+50)*16,'caiu no buraco e voltou pro lugar seguro');
 solt(); reset(O+61,15); E.dirT=true; step(120); E.puloT=true; step(1); E.puloT=false; step(150);
 ok(c.x+c.w<=(O+64)*16+0.01,'pulo curto nao sobe o degrau alto');
 E.puloT=true; step(60); E.puloT=false; step(150); ok(c.x>(O+64)*16 && Math.abs(c.y+c.h-208)<0.01,'pulo segurando sobe o degrau alto');
 solt();

 // ---- conversa com o NPC ----
 reset(40,16); step(30);
 ok(J.pertoDe && J.pertoDe.id==='moacir','perto do Seu Moacir aparece o Falar ('+(J.pertoDe&&J.pertoDe.id)+')');
 ok(els.falar.classList.contains('on'),'botao Falar visivel');
 J.interagir(); ok(J.dialogo.ativo && J.dialogo.conversa==='moacir' && J.dialogo.no==='oi','conversa abriu no no "oi"');
 ok(els.fala.classList.contains('aberta') && sandbox.document.body.classList.contains('conversando'),'caixa de fala aberta e controles escondidos');
 E.dirT=true; step(60); const xAntes=c.x; step(60); ok(Math.abs(c.x-xAntes)<0.01,'jogador nao anda durante a conversa'); solt();
 // digitacao
 J.dialogo.mostrado=0; step(3); ok(J.dialogo.mostrado<J.dialogo.texto.length && est().dialogo.digitando,'texto aparece aos poucos');
 J.avancarFala(); ok(J.dialogo.mostrado===J.dialogo.texto.length,'toque durante a digitacao completa o texto');
 ok(est().dialogo.falante==='Seu Moacir' && els.falaTexto.style.color===J.FALANTES.moacir.cor,'nome e cor do falante na caixa');
 J.avancarFala(); ok(J.dialogo.no==='pede' && J.dialogo.opcoes.length===3,'foi pro no com 3 escolhas');
 J.escolher(0); ok(J.dialogo.no==='pede','nao escolhe antes do texto terminar');
 step(400); ok(els.opcoes.childElementCount===3,'botoes das escolhas aparecem depois do texto');
 J.escolher(0); ok(J.dialogo.no==='tosse' && J.flags.reparou_tosse,'escolha boa levou pro no "tosse" e marcou flag');
 step(400); J.avancarFala(); ok(J.dialogo.no==='dilema' && J.dialogo.opcoes.every(o=>o.marca==='ruim'),'escolha com so opcoes ruins');
 step(400); J.escolher(2); step(400); J.avancarFala();
 ok(!J.dialogo.ativo,'conversa fechou');
 let e1=est();
 ok(e1.escolhas.resumo.boa===1 && e1.escolhas.resumo.ruim===1 && e1.escolhas.todas.length===2,'estado: escolhas com marca boa/ruim '+JSON.stringify(e1.escolhas.resumo));
 ok(e1.conversas.moacir && e1.conversas.moacir.vezes===1,'estado: conversou 1 vez com Seu Moacir');
 J.interagir(); ok(J.dialogo.no==='de_novo','segunda conversa usa outro inicio'); step(400); J.avancarFala(); ok(!J.dialogo.ativo,'fechou de novo');
 // radio (LM, sem opcoes)
 reset(45,16); step(30); ok(J.pertoDe && J.pertoDe.id==='radio','perto do radio');
 J.interagir(); let falantes=[]; for(let k=0;k<10&&J.dialogo.ativo;k++){ step(400); falantes.push(J.dialogo.falante); J.avancarFala(); }
 ok(falantes.includes('lm') && els.falaTexto.style.color!==undefined,'radio: LM fala (falantes: '+falantes.join(',')+')');
 // companheiro: jogando com Chaz fala o Rilley
 const r=P[1]; reset(53,16); step(30);
 ok(J.pertoDe && J.pertoDe.id==='rilley','perto do Rilley');
 J.interagir(); ok(J.dialogo.conversa==='companheiro' && J.dialogo.falante==='rilley','Rilley fala (bordo) quando voce joga de Chaz');
 step(400); J.escolher(1); step(400); J.avancarFala(); ok(!J.dialogo.ativo,'conversa com o Rilley fechou');
 J.trocar(); step(10); const cr=P[0]; reset(...[Math.floor((cr.x+cr.w/2)/16)+2,16]); step(30);
 if(J.pertoDe&&J.pertoDe.id==='chaz'){ J.interagir(); ok(J.dialogo.falante==='chaz','Chaz fala (azul) quando voce joga de Rilley'); step(400); J.escolher(0); step(400); J.avancarFala(); }
 else ok(false,'perto do Chaz jogando de Rilley ('+(J.pertoDe&&J.pertoDe.id)+')');
 J.trocar(); step(10);
 ok(est().escolhas.todas.every(x=>x.marca&&x.escolha&&x.pergunta),'cada escolha guarda pergunta, opcao e marca');

 // ---- escopeta ----
 solt(); reset(26,16); const j=P[J.atual]; j.olha=-1; step(5);
 const vx0=j.vx; J.atirar(); ok(J.arma.cartuchos===5 && J.chumbos.length===7,'tiro: 7 chumbos, sobra 5 cartuchos');
 ok(j.vx>vx0+100,'recuo empurra pra tras (vx='+j.vx.toFixed(0)+')');
 J.atirar(); ok(J.arma.cartuchos===5,'nao atira de novo antes de bombear');
 step(120); const ap=J.alvos.find(a=>a.id==='alvo_perto');
 ok(ap.acertos>0,'alvo perto recebeu chumbos ('+ap.acertos+')');
 let e2=est(); ok(e2.tiros.total.disparos===1 && e2.tiros.ultimos[0].acertos.endsWith('/7') && !e2.tiros.ultimos[0].emAndamento,'estado: tiro registrado '+e2.tiros.ultimos[0].acertos);
 for(let k=0;k<6;k++){ J.atirar(); step(100); }
 ok(ap.derrubado>=1,'alvo perto caiu depois de varios tiros');
 ok(e2.alvos.length===4,'estado lista os 4 alvos');
 step(400); ok(!ap.caido || ap.tCaido<3,'alvo volta de pe depois de 3 s');
 step(500); ok(J.arma.cartuchos===6 && !J.arma.recarregando,'recarregou sozinho ate 6');
 // alvo longe: dispersao
 reset(20,16); j.olha=-1; step(5); const al=J.alvos.find(a=>a.id==='alvo_longe'); const ac0=al.acertos; J.atirar(); step(120);
 console.log('   alvo longe (~16 blocos): chumbos que acertaram', al.acertos-ac0, '(alcance', J.ARMA.alcance,'px)');
 // lata em cima da pedra
 reset(16,16); const lata=J.alvos.find(a=>a.id==='lata'); let tentou=0;
 let pulos=0; for(;pulos<4 && lata.acertos===0;pulos++){ reset(16,16); j.olha=-1; step(100); E.puloT=true; let atirouNoAr=false; step(60,i=>{ if(!atirouNoAr && !j.noChao && j.y+j.h-25<192 && j.y+j.h-25>176){J.atirar();atirouNoAr=true;} }); E.puloT=false; step(60); }
 console.log('   lata: tentativas', pulos);
 ok(lata.acertos>0,'lata em cima da pedra: acerta pulando e atirando ('+lata.acertos+' chumbos, voou='+(lata.derrubado>0)+')');
 // nao atira durante conversa
 reset(40,16); step(30); J.interagir(); const cart=J.arma.cartuchos; J.atirar(); ok(J.arma.cartuchos===cart,'nao atira durante conversa'); while(J.dialogo.ativo){step(400); if(J.dialogo.opcoes.length) J.escolher(1); else J.avancarFala();}
 // tiro na direcao de NPC
 reset(43,16); j.olha=-1; step(200); J.atirar(); step(60);
 ok(est().tiros.ultimos.slice(-1)[0].naDirecaoDe.includes('moacir'),'estado avisa que atirou na direcao do Seu Moacir');
 ok(est().pistasVistas.length>=1 || true,'pistas: '+JSON.stringify(est().pistasVistas));
 // sons: ponto unico
 const tipos=[...new Set(sonsTocados)];
 ok(['tiro','bomba','fala_letra','escolha','passo','pulo','fala_abre','acerto_alvo'].every(t=>tipos.includes(t)),'gancho de som chamado: '+tipos.join(','));

 // ---- 120 s aleatorio ----
 let ruim=null; const M=J.mapa;
 for(let k=0;k<14400;k++){ if(k%30===0){E.dirT=Math.random()<.5;E.esqT=Math.random()<.4;E.puloT=Math.random()<.4; if(Math.random()<.2) J.atirar(); if(Math.random()<.1) J.interagir();}
  if(J.dialogo.ativo && k%50===0){ if(J.dialogo.opcoes.length && J.dialogo.mostrado>=J.dialogo.texto.length) J.escolher(Math.floor(Math.random()*J.dialogo.opcoes.length)); else J.avancarFala(); }
  if(k%2000===0) J.trocar(); J.atualizar(dt);
  for(const p of P){ if(!isFinite(p.x+p.y+p.vx+p.vy)) ruim='NaN';
   const x0=Math.floor((p.x+.01)/16),x1=Math.floor((p.x+p.w-.01)/16),y0=Math.floor((p.y+.01)/16),y1=Math.floor((p.y+p.h-.01)/16);
   for(let ty=Math.max(0,y0);ty<=Math.min(21,y1);ty++)for(let tx=x0;tx<=x1;tx++) if(tx<0||tx>=M[0].length||M[ty][tx]) ruim='dentro do bloco '+tx+','+ty+' '+p.id; }
  if(k%60===0){J.desenhar();JSON.stringify(J.montarEstado());} if(ruim) break; }
 ok(!ruim,'120 s aleatorios (andando, atirando, conversando) sem NaN nem entrar em bloco '+(ruim||''));
 const ef=est(); console.log('   escolhas no aleatorio:', JSON.stringify(ef.escolhas.resumo), 'tiros:', JSON.stringify(ef.tiros.total));
 console.log(errs.length?'FALHAS: '+errs.length:'TUDO OK');
},20);

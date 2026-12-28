// Testes do chefe rato (sistemas/chefe_rato.js) e do save (motor/salvar.js): aviso antes do agarrao, soltar, socorro, os dois
// finalizadores com cada personagem, vapor, as regras de cada dificuldade, e o save sobrevivendo a fechar e abrir o jogo.
// Uso: node testes/testar_rato.js     (robo 20 = placar do robo, 20 lutas por dificuldade; robo 20 vapor = sem dar um tiro)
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
const guardado=JSON.parse(process.env.GUARDADO||'{}'); sandbox.localStorage={getItem:k=>k in guardado?guardado[k]:null,setItem:(k,v)=>{guardado[k]=String(v)},removeItem:k=>{delete guardado[k]}};
const sonsTocados=[]; sandbox.aoSom=(e)=>sonsTocados.push(e);

// abre o jogo de novo do zero (como fechar e abrir a pagina), com o que ficou guardado no aparelho
function abrirDeNovo(guard,claude){ const s=Object.assign({},sandbox,{claude,localStorage:{getItem:k=>k in guard?guard[k]:null,setItem:(k,v)=>{guard[k]=String(v)}}}); delete s.jogo; for(const k in els) delete els[k]; s.window=s; vm.createContext(s); vm.runInContext(code,s); return s; }
vm.createContext(sandbox);
vm.runInContext(code,sandbox);
const espera=ms=>new Promise(r=>setTimeout(r,ms));
setTimeout(async()=>{
 const J=sandbox.jogo, P=J.pers, E=J.ent, dt=1/120, C=J.chefe, CR=J.CR, A=J.arma, S=J.saude;
 const semente=n=>{ let a=n>>>0; sandbox.Math.random=()=>{ a=(a+0x6D2B79F5)|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; };
 const ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
 const seg=(s,f)=>{for(let i=0;i<Math.round(s*120);i++){f&&f(i);J.atualizar(dt); if(i%30===0) J.desenhar();}};
 const solt=()=>{E.dirT=E.esqT=E.puloT=E.correrT=false;}, meio=e=>e.x+e.w/2;
 let todos=[]; sandbox.aoEvento=null; const evs=()=>J.montarEstado().eventos, teve=t=>evs().some(e=>e.tipo===t);
 // robo: so com os botoes, reage a cada 0,16 s. vapor=true: nao atira nem bate, so usa as valvulas
 // os golpes do hardcore: pular o bote de quatro, sair de cima das bolhas, ignorar a finta (braco caido). true = ja decidiu
 const REAGE=0.2, VACILA=0.1; let vacilo=false;   // o robo so "ve" um golpe novo depois disso, e em 1 de cada 10 botes se distrai, como gente
 function contraEsperto(j,r,dx,d,lado,anda,T){ if(!J.esperto||!J.esperto()) return false;
   if(r.estado==='agacha'||r.estado==='salta'){ if(r.estado==='agacha'&&r.t<REAGE){ if(r.t<dt*20) vacilo=sandbox.Math.random()<VACILA; return false; } if(vacilo) return false; const falta=(d-70)/520+(r.estado==='agacha'?r.preparo-r.t:0); if(lado!==-r.olha) return false; if(falta<0.17){ E.puloT=true; T(0.45); } else T(Math.max(0.03,Math.min(0.1,falta-0.15))); return true; }
   if(r.estado==='submerso'){ if(r.saiX!==null&&r.t>r.nada+REAGE&&Math.abs(meio(j)-r.saiX)<82){ const foge=meio(j)>=r.saiX?1:-1, parede=foge>0?J.ARENA.x1-j.x:j.x-J.ARENA.x0; anda(parede<100?-foge:foge); return true; } }
   return false; }
 function robo(vapor){ let t=0; return ()=>{ t-=dt; if(t>0) return; t=0.16; const j=P[J.atual], r=C.rato, dx=r.x-meio(j), d=Math.abs(dx), lado=Math.sign(dx)||1, naFrente=lado===-r.olha; solt(); const anda=(l,c)=>{ if(l>0) E.dirT=true; else E.esqT=true; E.correrT=c!==false; }, contra=(...a)=>contraEsperto(...a,anda,v=>{t=v});
   if(j.pego){ J.atirar(); return; } if(contra(j,r,dx,d,lado)) return;
   const folga=r.estado==='tonto'||r.estado==='submerso'&&r.saiX===null||r.estado==='devora'||d>230&&r.estado==='anda'; if(j.curando&&(folga||d>150)){ t=0.1; return; } if(folga&&J.sangrando(j)&&J.podeCurar(j)&&J.mochila.itens.curativo>0&&j.noChao&&Math.abs(j.vx)<5){ J.curarAtual(); if(j.curando) return; } if(C.fim||S[j.id]&&S[j.id].morto>0) return;
   const ameaca=['fareja','levanta','ameaca','agarra'].includes(r.estado);
   if(vapor){ const i=meio(j)<(J.ARENA.x0+J.ARENA.x1)/2?0:1, v=J.VALVULAS[i], pronta=C.valvulas[i].espera<=0;
     if(r.queimado&&J.esperto&&J.esperto()&&J.valvulaPerto()===i&&pegaVapor(r,v.bico)){ J.interagir(); return; }   // ele ficou de pe na faixa: e agora
     const parede=lado>0?j.x-J.ARENA.x0:J.ARENA.x1-j.x; if((ameaca&&d<170||r.estado==='prepara'&&d<125)&&naFrente){ anda(d<95||parede<70?lado:-lado); return; }
     const k=pronta?i:1-i, a=J.VALVULAS[k]; if(Math.abs(meio(j)-a.x)>14){ anda(a.x-meio(j)); return; } if(pegaVapor(r,a.bico)) J.interagir(); return; }
   if(ameaca&&naFrente){ if(r.estado==='ameaca'&&d>75&&A.cartuchos>0&&r.t<0.55){ if(j.olha!==lado) anda(lado,false); else J.atirar(); return; } if(d<165){ anda(d<80?lado:-lado); return; } }
   if(r.estado==='prepara'&&naFrente&&d<130){ anda(-lado); return; }
   const vp=J.valvulaPerto(); if(vp>=0&&pegaVapor(r,J.VALVULAS[vp].bico)){ J.interagir(); return; }
   if(d<130&&naFrente){ const parede=lado>0?j.x-J.ARENA.x0:J.ARENA.x1-j.x; if(parede>40){ anda(-lado); return; } anda(lado); return; }
   if(j.olha!==lado){ anda(lado,false); t=0.05; return; } if(d<185||J.ARMA.tipo==='corpo'&&d<100) J.atirar(); else anda(lado,false); }; }
 const preso={levanta:1,ameaca:1,agarra:1,finta:1,segura:1,tonto:1,agacha:1,salta:1,para:1};   // queimado uma vez: so nesses ele nao foge do chiado
 const pegaVapor=(r,b)=>Math.abs(r.x-b)<CR.vapor.largo-8&&(!(J.esperto&&J.esperto())||!r.queimado||!!preso[r.estado]);
 const conta={};
 function luta(d,n,vapor){ semente(n); J.comecarChefe(d); const R=robo(vapor); let i=0; for(;i<120*(d==='hardcore'?480:240)&&!C.fim;i++){ R(); J.atualizar(dt); if(process.env.CONTA) for(const e of evs()) if(!e.contado&&/rato|vapor|amigo|chefe_m/.test(e.tipo)){ e.contado=1; conta[e.tipo]=(conta[e.tipo]||0)+1; } } solt(); return {ganhou:!!(C.fim&&C.fim.ganhou),titulo:C.fim&&C.fim.titulo,t:Math.round(i/120),vida:Math.round(C.rato.vida),tempo:C.fim?'':'acabou o tempo',balas:A.cartuchos+(A.reserva||0)}; }
 seg(5); if(J.cenaAtiva()) J.sairDaCena(true); seg(0.3);
 if(process.argv[2]==='ver'){ if(process.argv[6]) luta(process.argv[3],1,true); semente(+process.argv[4]||1); J.comecarChefe(process.argv[3]); const R=robo(process.argv[5]==='vapor'); for(let i=0;i<120*60&&!C.fim;i++){ R(); J.atualizar(dt); if(i%60===0) console.log((i/120).toFixed(1),C.rato.estado,Math.round(C.rato.x-J.ARENA.x0),C.rato.olha,Math.round(C.rato.vida),'j',Math.round(meio(P[J.atual])-J.ARENA.x0),Math.round(J.saudeDe(P[J.atual]).vida),C.valvulas.map(v=>v.espera.toFixed(0)).join()); } return; }
 if(process.argv[2]==='robo'){ const N=+process.argv[3]||10; for(const d of process.env.DIF?process.env.DIF.split(','):['facil','medio','dificil','hardcore']){ let g=0,t=0,b=0,v=0; for(let n=1;n<=N;n++){ const r=luta(d,n,process.argv[4]==='vapor'); if(r.ganhou){g++;t+=r.t;b+=r.balas;} else { v+=r.vida; if(process.argv[5]) console.log(JSON.stringify([n,r,Math.round(meio(P[J.atual])-J.ARENA.x0),Math.round(C.rato.x-J.ARENA.x0),C.rato.estado,C.valvulas.map(v=>Math.round(v.espera)),evs().slice(-6).map(e=>e.tipo)])); } } console.log(d,'ganhou',g+'/'+N,'tempo',Math.round(t/g),'balas',Math.round(b/g),'vida dele quando perde',Math.round(v/(N-g)),process.env.CONTA?JSON.stringify(conta):''); } return; }

 // ---- entrar guarda a fase de teste; o Andy nao entra ----
 const antes={mapa:JSON.stringify(J.mapa),npcs:J.npcs.length,itens:J.itens.length,tem:J.maos.tem.join()};
 semente(3); J.comecarChefe('medio'); ok(C.ativa&&C.rato.vida===CR.vida.medio&&A.reserva!==null,'a luta comeca, com municao contada'); ok(P.every(p=>p.y+p.h===256),'todos no chao da galeria');
 seg(1); ok(J.andy.x===null,'Andy nao esta na luta'); ok(J.zumbis.length===0,'sem zumbi junto');
 // ---- sempre avisa antes de agarrar ----
 const r=()=>C.rato, por=(estado,o)=>{ r().estado=estado; r().t=0; r().fez=0; Object.assign(r(),o||{}); };
 const lugar=(d,dist,i)=>{ J.comecarChefe(d||'medio'); const k=i||0; while(J.atual!==k) J.trocar(); for(const p of P) p.ajudaEm=1e9; const j=P[k]; por('anda',{x:85*16,olha:-1,agarraEm:99,mordeEm:99}); j.x=r().x-(dist||110)-j.w/2; j.olha=1; return j; };
 let j=lugar('medio'); r().agarraEm=0; let ordem=[]; seg(4,()=>{ const e=r().estado; if(ordem[ordem.length-1]!==e) ordem.push(e); });
 ok(ordem.join('>').includes('fareja>levanta>ameaca>agarra>segura'),'antes de agarrar: '+ordem.slice(0,6).join(' > '));
 // ---- da pra sair: correr pra longe ou passar por baixo ----
 j=lugar('medio'); r().agarraEm=0; seg(3,()=>{ if(['levanta','ameaca','agarra'].includes(r().estado)){ E.esqT=true; E.correrT=true; } }); solt(); ok(teve('rato_errou')&&!j.pego,'correr pra longe no aviso: ele erra');
 // ---- barriga ----
 j=lugar('medio',100); por('ameaca'); r().olha=-1; const v0=r().vida; J.atirar(); seg(0.5); const naBarriga=v0-r().vida; j=lugar('medio',100); const v1=r().vida; J.atirar(); seg(0.5); const noCorpo=v1-r().vida;
 ok(naBarriga>noCorpo*1.6,'de pe, a barriga e o ponto fraco: '+naBarriga.toFixed(0)+' contra '+noCorpo.toFixed(0)); j=lugar('medio',100); por('ameaca'); for(let k=0;k<3;k++){ J.atirar(); A.espera=0; seg(0.1); } seg(0.2); ok(teve('rato_tonto')&&r().estado==='tonto','dano na barriga derruba antes do bote');
 // ---- soltar ----
 const pegar=(d,vida,i)=>{ const q=lugar(d,110,i); J.saudeDe(q).vida=vida||100; por('agarra'); r().t=0.1; for(let k=0;k<60&&!q.pego;k++) J.atualizar(dt); return q; };
 j=pegar('medio'); ok(j.pego===r(),'agarrou'); for(let k=0;k<12&&j.pego;k++){ J.apertarBote(); seg(0.12); } ok(!j.pego&&S.chaz.vida>=90,'apertando sem parar se solta sem dano');
 j=pegar('medio'); seg(3.6); ok(!j.pego&&S.chaz.vida>40&&!S.chaz.morto&&teve('rato_arremessou'),'nao soltou com vida boa: e arremessado, machuca, nao mata'); seg(2); ok(j.y+j.h===256,'e cai no chao');
 j=pegar('medio',20); P[1].ajudaEm=0; P[1].x=j.x-120; seg(2); ok(!j.pego&&!S.chaz.morto&&teve('amigo_ajudou'),'um amigo atira na pata e solta');
 j=pegar('medio',20); J.trocar(); const am=P[J.atual]; am.x=r().x-150; am.olha=1; seg(0.1); J.atirar(); seg(0.4); ok(!j.pego,'trocar de personagem e atirar nele tambem solta');
 // ---- finalizadores: cada personagem, os dois jeitos ----
 for(const [i,p] of P.entries()) for(const como of ['perna','cabeca']){ j=pegar('medio',20,i); C.rato.forcar=como; let bat=0; const n0=sonsTocados.length; seg(9.5); ok(S[p.id]&&S[p.id].morto>0&&S[p.id].causa==='rato_'+(como==='perna'?'batido':'cabeca')&&C.fim&&!C.fim.ganhou,p.nome+' morre: '+como+' / '+(C.fim&&C.fim.texto)); if(como==='perna'){ bat=sonsTocados.slice(n0).filter(s=>(s.nome||s.evento||s)==='rato_batida').length; ok(J.pedacos.length>=3,'estoura no chao em pedacos'); } }
 j=pegar('medio',CR.final.vidaAte+5); C.rato.forcar='perna'; seg(4); ok(!S.chaz.morto,'com vida acima do limite nunca tem finalizador');
 // ---- vapor: mata sem bala ----
 j=lugar('medio'); j.x=J.VALVULAS[0].x-10; r().x=J.VALVULAS[0].bico; const v2=r().vida; ok(J.valvulaPerto()===0,'botao da valvula aparece do lado dela'); J.interagir(); seg(1); ok(v2-r().vida===CR.vapor.dano.medio&&r().estado==='tonto','vapor tira '+CR.vapor.dano.medio+' e deixa tonto'); ok(J.valvulaPerto()===-1,'depois a pressao tem que voltar');
 let gv=null; for(let n=1;n<=15&&!gv;n++){ const q=luta('medio',n,true); if(q.ganhou) gv=q; } ok(gv&&gv.balas===14,'da pra ganhar so com o vapor, sem gastar bala: '+JSON.stringify(gv));
 let gt=null; for(let n=1;n<=15&&!gt;n++){ const q=luta('medio',n); if(q.ganhou) gt=q; } ok(gt,'da pra ganhar atirando: '+JSON.stringify(gt));
 const matar=()=>{ let q=P[J.atual]; for(const p of P) p.ajudaEm=1e9; J.saudeDe(q).vida=20; por('agarra',{x:85*16,olha:-1}); q.x=r().x-110; q.y=256-q.h; r().t=0.1; seg(3.6); const gravado=JSON.stringify(J.veSalvo()); seg(6.4); return {q,gravado}; };
 // ---- facil e medio: a vontade ----
 for(const d of ['facil','medio']){ for(let k=0;k<5;k++){ J.comecarChefe(d); matar(); } ok(C.fim&&els.btDeNovo.textContent==='Tentar de novo'&&!C.fim.conta,d+': tenta de novo a vontade'); }
 // ---- dificil: 3, gravadas no comeco da luta ----
 J.sairChefe(); J.comecarChefe('dificil'); ok(JSON.parse(guardado.chazRileySalvo).chefes.rato.usadas===1,'dificil: a tentativa e gravada quando a luta COMECA'); matar(); ok(C.fim.conta==='Tentativas: sobram 2 de 3','sobram 2');
 J.comecarChefe('dificil'); matar(); J.comecarChefe('dificil'); ok(J.estadoChefe().tentativas.usadas===3,'terceira'); matar(); ok(C.fim.titulo==='Acabaram as tentativas'&&J.veSalvo().chefes.rato.usadas===0,'acabaram: volta pro comeco do capitulo');
 J.comecarChefe('dificil'); J.comecarChefe('dificil'); J.comecarChefe('dificil'); J.comecarChefe('dificil'); ok(J.estadoChefe().tentativas.usadas===1&&C.plano.aviso,'fechou no meio da terceira: a proxima ja e do comeco do capitulo');
 // ---- hardcore ----
 J.sairChefe(); J.comecarChefe('hardcore'); let m=matar(); ok(!C.fim&&J.atual!==0&&S.chaz.morto>0,'hardcore: Chaz morreu, a luta segue com '+P[J.atual].nome); ok(JSON.parse(m.gravado).chefes.rato.mortos.includes('chaz'),'a morte ja estava gravada no meio do finalizador');
 J.trocar(); ok(P[J.atual].id!=='chaz','trocar pula quem morreu');
 { const s2=abrirDeNovo(guardado); await espera(80); const J2=s2.jogo; J2.comecarChefe('hardcore'); ok(J2.saude.chaz&&J2.saude.chaz.morto>0&&J2.atual!==0,'fechou e abriu: Chaz continua morto'); for(let i=0;i<60;i++) J2.atualizar(dt); J2.desenhar(); }
 matar(); ok(!C.fim,'ainda tem um vivo'); matar(); ok(C.fim&&C.fim.titulo==='Fim','todos morreram: acabou a corrida'); J.comecarChefe('hardcore'); ok(P.every(p=>!(S[p.id]&&S[p.id].morto>0)),'corrida nova comeca com todos');
 // ---- so o hardcore: finta, bote de quatro, agua, chiado, banquete ----
 { const teve=t=>evs().some(e=>e.tipo===t&&!e.velho), limpa=()=>evs().forEach(e=>{ e.velho=1; });   // so o que aconteceu neste caso
  const X=CR.esperto.hardcore, hc=(dist,o)=>{ limpa(); J.sairChefe(); J.veSalvo().chefes.rato.mortos.length=0; J.comecarChefe('hardcore'); while(J.atual!==0) J.trocar(); for(const p of P) p.ajudaEm=1e9; const q=P[0]; por('anda',Object.assign({x:85*16,olha:-1,agarraEm:99,mordeEm:99,saltaEm:99,mergulhaEm:99},o)); q.x=r().x-dist-q.w/2; q.olha=1; return q; };
  const dor=q=>100-J.saudeDe(q).vida;
  ok(CR.mordida.prepara.hardcore>=0.35&&X.bote.prepara>=0.35&&X.bote.prepara2>=0.35&&CR.agarrao.aviso.hardcore>=0.35&&X.agua.aviso>=0.35,'todo golpe do hardcore avisa por 0,35 s ou mais');
  for(const d of ['facil','medio','dificil']){ J.sairChefe(); J.comecarChefe(d); por('anda',{x:85*16,olha:-1,agarraEm:0,saltaEm:-9,mergulhaEm:-9,mordeEm:99}); r().vida=r().vidaMax*0.3; P[J.atual].x=r().x-150; const viu=new Set(); seg(9,()=>{ viu.add(r().estado); P[J.atual].pisca=0; }); ok(!['finta','agacha','salta','mergulha','submerso','recua','devora'].some(e=>viu.has(e))&&!J.esperto(),d+': nada disso aparece'); }
  // finta: desce sem agarrar; o braco conta a verdade antes
  let q=hc(110,{agarraEm:0}); let fingiu=0, deVerdade=0, bracoF=null, bracoV=null; for(let n=1;n<=14;n++){ q=hc(110,{agarraEm:0}); semente(n); let viu=''; for(let i=0;i<120*4&&!viu;i++){ J.atualizar(dt); if(r().t>0.05&&(r().estado==='finta'||r().estado==='ameaca')) viu=r().estado; } const b=J.poseDoRato(r()); if(viu==='finta'){ fingiu++; bracoF=b; for(let i=0;i<150&&r().estado!=='anda';i++) J.atualizar(dt); ok(!q.pego&&dor(q)===0,'finta '+n+': nao agarra nem machuca'); } else { deVerdade++; bracoV=b; } }
  ok(fingiu>=3&&deVerdade>=3,'mistura: '+fingiu+' fintas, '+deVerdade+' de verdade'); ok(bracoF.braco>10&&!bracoF.cab.boca&&bracoV.braco<-30&&bracoV.cab.boca,'na finta o braco fica caido e a boca fechada; de verdade, braco no alto e boca aberta');
  const demoras=[]; for(let n=1;n<=12;n++){ hc(110,{agarraEm:0}); semente(n+50); for(let i=0;i<300&&r().estado!=='ameaca'&&r().estado!=='finta';i++) J.atualizar(dt); if(r().estado==='ameaca') demoras.push(r().avisoAte); } ok(Math.min(...demoras)>=CR.agarrao.aviso.hardcore&&Math.max(...demoras)-Math.min(...demoras)>0.25,'o tempo de pe muda: '+demoras.map(v=>v.toFixed(2)).join(' '));
  // bote de quatro: parado e correndo leva; pulando nao
  q=hc(180,{saltaEm:0}); seg(1.6); ok(teve('rato_bote_pegou')&&dor(q)>0&&J.saudeDe(q).vida>0,'bote de quatro: parado, leva '+dor(q));
  q=hc(180,{saltaEm:0}); seg(1.6,()=>{ E.esqT=true; E.correrT=true; }); solt(); ok(dor(q)>0,'so correr pra longe nao escapa');
  for(const dist of [120,180,250]){ q=hc(dist,{saltaEm:0}); seg(1.7,()=>{ E.puloT=r().estado==='salta'&&(dist<200||(meio(q)-r().x)*r().olha<170)||r().estado==='agacha'&&dist<150&&r().t>r().preparo-0.1; }); solt(); ok(dor(q)===0&&teve('rato_bote_errou'),'pulou por cima, de '+dist+' px: nada'); }
  q=hc(180,{saltaEm:0}); J.saudeDe(q).feridas.push({parte:'perna',tipo:'pancada',t:0,cura:99,curativo:false,dps:0,ate:0,ox:0,oy:0}); seg(1.7,()=>{ E.puloT=r().estado==='salta'; }); solt(); ok(!teve('rato_bote_pegou'),'com a perna ferida ainda da pra pular');
  q=hc(60); r().x=J.ARENA.x0+92; q.x=J.ARENA.x0+40; por('salta',{olha:-1,andou:0}); q.pisca=0; seg(0.5); ok(!teve('rato_bote_pegou'),'encostado na parede o bote nao morde parado');
  q=hc(5); q.pisca=0; seg(1); ok(teve('rato_abriu_espaco')&&Math.abs(meio(q)-r().x)>70,'ficar embaixo dele nao e esconderijo');
  // agua
  q=hc(110,{mergulhaEm:0}); seg(1.5); ok(!teve('rato_mergulhou'),'com mais da metade da vida nao mergulha');
  q=hc(110,{mergulhaEm:0}); r().vida=r().vidaMax*0.45; const vm=r().vida; seg(1.2); ok(r().estado==='submerso'&&J.ondas().length>0,'menos da metade: mergulha e a agua mexe'); J.atirar(); seg(0.2); ok(r().vida===vm,'dentro da agua nada acerta ele'); let tb=0; seg(4.5,()=>{ if(r().estado==='submerso'&&r().saiX!==null) tb+=dt; }); ok(tb>=0.8&&teve('rato_borbulhou')&&teve('rato_pegou_de_baixo'),'bolhas por '+tb.toFixed(2)+' s; quem fica em cima leva');
  q=hc(110,{mergulhaEm:0}); r().vida=r().vidaMax*0.45; seg(6,()=>{ solt(); if(r().estado==='submerso'&&r().saiX!==null&&r().t>r().nada+0.35){ if(r().saiX>J.ARENA.x0+300) E.esqT=true; else E.dirT=true; } }); solt(); ok(teve('rato_saiu_da_agua')&&!teve('rato_pegou_de_baixo'),'saiu de cima das bolhas, andando: nada');
  // chiado
  { q=hc(110,{mergulhaEm:0}); r().vida=r().vidaMax*0.45; seg(6,()=>{ E.puloT=r().estado==='submerso'&&r().saiX!==null&&r().t>r().nada+X.agua.aviso-0.12||r().estado==='emerge'; }); solt(); ok(teve('rato_saiu_da_agua')&&!teve('rato_pegou_de_baixo'),'ou pular na hora que ele sai: nada'); }
  const vv=(queimado,estado)=>{ q=hc(110); q.x=J.VALVULAS[0].x-10; r().x=J.VALVULAS[0].bico+10; r().olha=-1; r().queimado=queimado; if(estado) por(estado,{avisoAte:0.78,preparo:0.56}); const v=r().vida; J.interagir(); seg(1); return v-r().vida; };
  ok(vv(0)===CR.vapor.dano.hardcore,'primeira vez: o vapor pega'); ok(vv(1)===0&&teve('rato_desviou'),'ja queimado e solto: escuta e pula fora'); ok(vv(1,'ameaca')===CR.vapor.dano.hardcore,'ja queimado, mas de pe: pega'); ok(vv(1,'agacha')===CR.vapor.dano.hardcore,'ja queimado, mas agachado pro bote: pega');
  // comer
  q=hc(110); r().vida=200; J.saudeDe(q).vida=20; por('agarra'); r().t=0.1; seg(3); seg(11,()=>{ E.esqT=J.atual!==0; }); solt(); ok(teve('rato_comeu')&&r().vida>200+0.15*r().vidaMax&&r().raiva===1,'matou, comeu e se curou: 200 > '+Math.round(r().vida));
  q=hc(110); r().vida=200; por('devora',{barriga:0,curou:0}); r().t=1.5; q.x=r().x-90; q.olha=1; for(let k=0;k<3&&r().estado==='devora';k++){ J.atirar(); A.espera=0; seg(0.15); } ok(teve('rato_largou_a_comida'),'atirar nele comendo faz largar');
  q=hc(250); r().vida=200; J.saudeDe(q).vida=0.01; J.saudeDe(q).feridas.push({parte:'braco',tipo:'arranhao',t:0,cura:99,curativo:false,dps:1,ate:99,ox:0,oy:0}); seg(9); ok(S.chaz.morto>0&&teve('rato_comeu'),'quem sangra ate cair tambem vira comida');
  const fala=d=>{ J.sairChefe(); limpa(); J.comecarChefe(d); return evs().filter(e=>e.tipo==='aviso'&&!e.velho).map(e=>e.texto).join(); }; ok(!/v[aá]lvula|amarela/.test(fala('hardcore')),'hardcore: sem conselho na tela'); ok(/válvula/.test(fala('medio')),'medio: continua ensinando');
  J.sairChefe(); J.veSalvo().chefes.rato.mortos.length=0; J.comecarChefe('hardcore'); }
 // ---- sair devolve tudo ----
 J.sairMissao(); ok(JSON.stringify(J.mapa)===antes.mapa&&J.npcs.length===antes.npcs&&J.itens.length===antes.itens&&J.maos.tem.join()===antes.tem&&A.reserva===null,'sair devolve a fase de teste igual');
 seg(1); J.comecarMissao('medio'); seg(0.2); J.sairMissao(); ok(!C.ativa,'a missao continua funcionando depois');

 // ---- a historia: capitulos ----
 ok(J.ORDEM_HISTORIA.every(id=>J.CAPITULOS.filter(c=>c.cenas.includes(id)).length===1),'toda cena da historia esta em um capitulo, uma vez');
 J.comecarHistoria('dificil'); let h=J.veSalvo().historia; ok(h&&h.cena==='elevador'&&h.dif==='dificil','comecar a historia grava o capitulo 1');
 J.comecarCena('rua',true); ok(J.veSalvo().historia.cena==='elevador','mesma parte do capitulo: nao regrava');
 J.relacaoDe('chaz','lm').amizade=3; J.historia.foto='guardar'; J.historia.galoes=2; J.comecarCena('apartamento5',true); J.comecarCena('carro7',true); h=JSON.parse(guardado.chazRileySalvo).historia;
 ok(h.cena==='carro7'&&h.estado.historia.foto==='guardar'&&h.estado.relacoes['chaz+lm'].amizade===3,'o ponto de gravacao do carro (capitulo 1, depois) guarda escolhas e amizade');
 { const s3=abrirDeNovo(Object.assign({},guardado)); await espera(80); const J3=s3.jogo; ok(els.btContinuar.hidden===false&&els.continuarOnde.textContent==='Cap. 1 · Difícil','menu: Continuar, '+els.continuarOnde.textContent); ok(J3.continuarHistoria()&&J3.estadoCena().id==='carro7'||J3.cena.id==='carro7','Continuar volta pro carro'); ok(J3.historia.foto==='guardar'&&J3.relacaoDe('chaz','lm').amizade===3&&J3.DIF().dano===J.DADOS.zumbis.dificuldades.dificil.dano,'com as escolhas, a amizade e a dificuldade'); }
 J.sairDaCena(false);
 // ---- dado estragado nao quebra ----
 for(const lixo of ['{','[]','{"v":1,"historia":{"quando":5,"cena":"__proto__","dif":"medio"}}','{"v":1,"historia":{"quando":"x"},"chefes":{"quando":9,"rato":{"usadas":-4,"mortos":["<b>"],"venceu":7}}}','{"v":99}']){ const s=abrirDeNovo({chazRileySalvo:lixo}); await espera(40); ok(s.jogo&&!s.jogo.veSalvo().historia,'guardado estragado e ignorado: '+lixo.slice(0,40)); }
 { const L=J.limparSalvo({v:1,historia:{quando:5,cena:'carro7',dif:'medio',estado:{historia:{balas:999,foto:'<img>',mortos:['chaz','x']},relacoes:{'chaz+lm':{amizade:3},'a b':{amizade:1}}}}}).historia.estado; ok(L.historia.balas===null&&L.historia.foto===null&&L.historia.mortos.join()==='chaz'&&Object.keys(L.relacoes).join()==='chaz+lm','campo por campo: so passa o que faz sentido'); }

 // ---- banco da pagina (window.claude de mentira) ----
 const fazClaude=(ini,o)=>{ o=o||{}; const B={dados:ini,log:[],ao:0,max:0}; B.claude={use:async n=>{ if(o.demora) await espera(o.demora); if(o.nulo===n) return null; return n==='db'?{doc:c=>{ B.caminho=c; return {get:async()=>{ B.log.push('get'); await espera(5); if(o.erroLer) throw new Error('fora do ar'); return {exists:!!B.dados,data:()=>Object.freeze(B.dados)}; },set:async v=>{ B.ao++; B.max=Math.max(B.max,B.ao); B.log.push('set'); await espera(15); B.dados=JSON.parse(JSON.stringify(v)); B.ao--; }}; }}:{id:async()=>'pessoa1'}; }}; return B; };
 { const B=fazClaude(null), g={}; abrirDeNovo(g,B.claude); await espera(90); ok(B.log.join()==='get'&&B.caminho==='data/users/pessoa1/jogo','sem jogo salvo: le o banco e nao escreve comeco vazio'); }
 { const B=fazClaude(null,{demora:60}), g={}; const s=abrirDeNovo(g,B.claude); await espera(40); for(let k=0;k<3;k++) s.jogo.comecarChefe('dificil'); ok(!B.log.length&&JSON.parse(g.chazRileySalvo).chefes.rato.usadas===3,'banco demorando: grava no aparelho, sem escrever la'); await espera(260); ok(B.log[0]==='get'&&B.log.includes('set')&&B.dados.chefes.rato.usadas===3,'depois da leitura, manda: '+B.log.join()); s.jogo.comecarChefe('hardcore'); s.jogo.comecarChefe('dificil'); s.jogo.comecarChefe('dificil'); await espera(120); ok(B.max===1&&B.dados.chefes.rato.usadas===s.jogo.veSalvo().chefes.rato.usadas,'uma escrita por vez, e a ultima chega'); }
 { const h2={v:1,historia:{quando:Date.now()+5000,cena:'sitio9',dif:'facil',estado:{historia:{foto:'jogar',mortos:[]},relacoes:{}}},chefes:null}, B=fazClaude(h2), g=Object.assign({},guardado); const s=abrirDeNovo(g,B.claude); await espera(100); ok(s.jogo.veSalvo().historia.cena==='cinema9'&&JSON.parse(g.chazRileySalvo).historia.cena==='cinema9'&&els.continuarOnde.textContent==='Cap. 3 · Fácil','o mais novo ganha: veio do banco (e um salvo na Cena 9 antiga abre na nova)'); ok(s.jogo.veSalvo().chefes&&B.dados.chefes,'parte por parte: os chefes do aparelho foram pro banco'); }
 { const h3={v:1,historia:{quando:5,cena:'elevador',dif:'facil',estado:{}},chefes:null}, B=fazClaude(h3), g=Object.assign({},guardado); const s=abrirDeNovo(g,B.claude); await espera(120); ok(s.jogo.veSalvo().historia.cena==='carro7'&&B.dados.historia.cena==='carro7','o mais novo ganha: o do aparelho vai pro banco'); }
 for(const n of ['db','user']){ const B=fazClaude(null,{nulo:n}), g={}; const s=abrirDeNovo(g,B.claude); await espera(60); s.jogo.comecarChefe('dificil'); ok(JSON.parse(g.chazRileySalvo).chefes.rato.usadas===1&&!B.log.length,'sem '+n+': continua gravando no aparelho'); }
 { const B=fazClaude(null,{erroLer:true}), g={}; const s=abrirDeNovo(g,B.claude); await espera(60); s.jogo.comecarChefe('dificil'); await espera(40); ok(!B.log.includes('set')&&JSON.parse(g.chazRileySalvo).chefes.rato.usadas===1,'leitura falhou: nunca escreve no banco'); }
 console.log(errs.length?'FALHAS: '+errs.length:'TUDO OK'); process.exit(errs.length?1:0);
},50);

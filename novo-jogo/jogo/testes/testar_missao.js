// Testes da missao (sistemas/missao.js), dos bandos e do barulho (bando.js), da municao contada (municao.js) e da morte justa.
// Um robo joga so com os botoes: anda, pula, atira, empurra e faz curativo. Uso: node testes/testar_missao.js   (robo 40 = placar de 40 partidas por dificuldade)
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
 const J=sandbox.jogo, P=J.pers, E=J.ent, dt=1/120, Z=J.DADOS.zumbis, A=J.arma, M=J.missao;
 // sorteio com semente: o robo joga sempre a mesma partida
 const semente=n=>{ let a=n>>>0; sandbox.Math.random=()=>{ a=(a+0x6D2B79F5)|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; };
 const ok=(c,m)=>{console.log((c?'OK  ':'FALHA ')+m); if(!c) errs.push(m)};
 const seg=(s,f)=>{for(let i=0;i<Math.round(s*120);i++){f&&f(i);J.atualizar(dt);}};
 const solt=()=>{E.dirT=E.esqT=E.puloT=E.correrT=false;};
 const meio=e=>e.x+e.w/2, evs=()=>J.montarEstado().eventos, teve=t=>evs().some(e=>e.tipo===t);
 // o robo: decide a cada 0,15 s (reacao de gente), so com os botoes
 function robo(){ let t=0, preso=0, xa=0, tAp=0;
  return ()=>{ t-=dt; if(t>0) return; t=0.15; const j=P[J.atual], s=J.saude[j.id]; solt();
   if(s&&s.agarrado||j.pego){ if(j.pego) J.apertarBote(); return; }
   if(j.curando) return;
   { const q=J.companheiroAge()&&J.amigoPerto(); if(q&&J.apuroDe(q)==='sangrando'&&!J.mochilaConta(q,'curativo')&&J.mochila.itens.curativo>0&&!J.podeCurar(j)) J.darDaMochila('curativo','coisa'); }   // amigo do lado sangrando sem curativo: da um
   const alvo=J.DADOS.missao.carro.col*16+8, noNivel=J.zumbis.filter(z=>z.estado!=='morto'&&Math.abs(z.y+z.h-j.y-j.h)<30).map(z=>({z,d:meio(z)-meio(j)})).sort((a,b)=>Math.abs(a.d)-Math.abs(b.d)), z=noNivel[0];
   // amigo com infectado em cima: vai la, bate, atira ou empurra (gente leva uns 0,6 s pra perceber)
   const apuro=P.find(p=>p!==j&&J.companheiroAge()&&J.apuroDe(p)==='agarrado'&&Math.abs(meio(p)-meio(j))<260&&Math.abs(p.y+p.h-j.y-j.h)<30); tAp=apuro?tAp+0.15:0;
   if(apuro&&tAp>0.6&&!(z&&z.d&&Math.abs(z.d)<40&&z.z.alvo!==apuro.id&&z.z.presa===j.id)){ const d=meio(apuro)-meio(j), emCima=J.zumbis.filter(q=>q.alvo===apuro.id&&q.estado==='agarrando'||q.salta&&q.salta.vit===apuro.id).sort((a,b)=>Math.abs(meio(a)-meio(j))-Math.abs(meio(b)-meio(j)))[0];
    if(emCima&&J.zumbiColado()===emCima){ J.interagir(); }
    const dz=emCima?meio(emCima)-meio(j):d, longe=J.ARMA.tipo==='corpo'?42:115; if(Math.abs(dz)>8&&Math.sign(dz)!==j.olha){ if(dz>0) E.dirT=true; else E.esqT=true; t=0.05; return; }
    if(Math.abs(dz)<longe&&A.espera<=0) { J.atirar(); return; } if(Math.abs(dz)>24){ if(dz>0) E.dirT=true; else E.esqT=true; const fr=Math.floor((meio(j)+Math.sign(dz)*22)/16); if(j.noChao&&J.solido(fr,Math.floor((j.y+j.h-1)/16))||!j.noChao&&j.vy<0) E.puloT=true; } return; }
   if(J.itemPerto&&J.itemPerto.tipo&&!(z&&Math.abs(z.d)<60)){ J.interagir(); return; }
   if(z&&Math.abs(z.d)<135){
     if(z.z.estado==='armando'&&Math.abs(z.d)<70&&j.noChao&&A.espera>0.2){ E.puloT=true; if(z.d>0) E.esqT=true; else E.dirT=true; return; }
     if(Math.abs(z.d)<34&&J.zumbiColado()){ J.interagir(); }
     if(Math.sign(z.d)!==j.olha){ if(z.d>0) E.dirT=true; else E.esqT=true; t=0.05; return; }
     const longe=J.ARMA.tipo==='corpo'?42:115; if(Math.abs(z.d)<longe){ if(!A.recarregando||A.cartuchos>0) J.atirar(); else if(Math.abs(z.d)<60){ if(z.d>0) E.esqT=true; else E.dirT=true; } return; }
   } else if(J.podeCurar(j)&&J.mochila.itens.curativo>0&&!(z&&Math.abs(z.d)<200)){ if(j.noChao&&Math.abs(j.vx)<5) J.curarAtual(); return; }
   if(M.chegou&&Math.abs(meio(j)-alvo)<30) return;
   const lado=Math.sign(alvo-meio(j)); if(lado>0) E.dirT=true; else E.esqT=true;
   const frente=Math.floor((meio(j)+lado*22)/16), pe=Math.floor((j.y+j.h-1)/16); preso=Math.abs(j.x-xa)<1?preso+1:0; xa=j.x;
   if(j.noChao&&(J.solido(frente,pe)||preso>2||(!J.solido(frente,pe+1)&&!J.solido(frente,21)))) E.puloT=true; else if(!j.noChao&&j.vy<0) E.puloT=true;
  }; }
 function partida(d,n){ semente(n); J.comecarMissao(d); const r=robo(); let maxZ=0, pegos=0; const tinha={}; for(let i=0;i<120*300&&!M.fim;i++){ r(); J.atualizar(dt); if(i%60===0) maxZ=Math.max(maxZ,J.zumbis.length); for(const p of P){ const a=p!==P[J.atual]&&J.apuroDe(p)==='agarrado'; if(a&&!tinha[p.id]) pegos++; tinha[p.id]=a; } } solt(); return {ganhou:M.fim&&M.fim.ganhou,titulo:M.fim&&M.fim.titulo,texto:M.fim&&M.fim.texto,t:Math.round(M.t),mortos:M.mortos,balas:A.reserva,maxZ,motor:M.motor,pegos,morreu:M.morreu&&!M.fim.ganhou?(M.morreu.jogador?'jogador':'companheiro'):M.fim&&M.fim.ganhou?null:'tempo'}; }
 seg(5); J.desenhar(); if(J.cenaAtiva()) J.sairDaCena(true); seg(0.3);
 const placar=+process.argv[3]||0;
 if(process.argv[2]==='robo'){ for(const d of (process.argv[4]||'facil,medio,dificil,hardcore').split(',')){ let g=0; const por={}, quem={}, l=[]; for(let n=1;n<=placar;n++){ const r=partida(d,n); if(r.ganhou) g++; else por[r.texto]=(por[r.texto]||0)+1; if(r.morreu) quem[r.morreu]=(quem[r.morreu]||0)+1; l.push(r); if(process.argv[5]) console.log(JSON.stringify([n,r.ganhou,Math.round(meio(P[J.atual])/16),r.t,+r.motor.toFixed(1),r.mortos,r.balas,J.ARMA.nome,evs().slice(-12).filter(e=>!/atirou|tiro_|viu|aviso|passo/.test(e.tipo)).map(e=>e.tipo+(e.tipo==='ferido'?':'+e.quem+e.tipo:'')).join(' ')])); } const med=k=>Math.round(l.reduce((s,r)=>s+r[k],0)/l.length); console.log(d,'ganhou',g+'/'+placar,'t',med('t'),'mortos',med('mortos'),'maxZ',Math.max(...l.map(r=>r.maxZ)),'amigos agarrados por partida',(l.reduce((s,r)=>s+r.pegos,0)/l.length).toFixed(1),'quem morreu',JSON.stringify(quem),JSON.stringify(por)); } return; }
 const c=P[0]; J.ligarCompanheiros(false);   // a cabeca dos companheiros tem teste proprio (testar_grupo.js)
 

 // ---- fase de teste continua livre ----
 ok(A.reserva===null,'fase de teste: municao infinita');
 J.ligarZumbis(true); J.zumbis.length=0; J.diretor.fila.length=0; J.diretor.atencao=0; for(let i=0;i<11;i++) J.fazerRuido(meio(c),260,'tiro'),seg(0.4);
 ok(J.diretor.fila.length+J.zumbis.filter(z=>z.cacando>0).length>=3,'tiros seguidos chamam um bando de 3 ou mais');
 J.diretor.fila.length=0; J.zumbis.length=0; J.diretor.atencao=0; J.diretor.espera=0; const b0=J.diretor.bandos; for(let i=0;i<12;i++) J.fazerRuido(meio(c),40,'golpe'),seg(0.2); ok(J.diretor.bandos===b0,'facao e faca nao chamam ninguem');
 // ---- os dois lados, de fora da tela ----
 J.zumbis.length=0; c.x=40*16; c.y=16*16-c.h; seg(2); J.chamarBando({n:4}); const lados=new Set(); let dentro=false; const vistos=new Set(); seg(5,()=>{ for(const z of J.zumbis) if(z.cacando>0&&!vistos.has(z)){ vistos.add(z); lados.add(Math.sign(z.x-c.x)); if(z.x>J.cam.x&&z.x<J.cam.x+480) dentro=true; } });
 ok(vistos.size===4&&lados.size===2&&!dentro,'bando de 4 nasce fora da tela, na frente e atras');
 ok(new Set([...vistos].map(z=>Math.round(z.v.velPerseguir))).size>=3,'cada um com a sua velocidade');
 ok([...vistos].every(z=>z.v.vida===Z.zumbi.vida),'sem inflar vida');
 // ---- investida ----
 const lugar=col=>{ J.ligarZumbis(false); J.diretor.fila.length=0; for(const p of P){ delete J.saude[p.id]; p.ajudaEm=1e9; p.acao=null; p.pego=null; } J.dor.pausa=0; c.x=col*16; c.y=16*16-c.h; c.vx=0; c.olha=1; P[1].x=5*16; P[2].x=4*16; seg(0.2); };
 const novo=(dx,o)=>{ const z=J.novoZumbi({id:'t',col:50,chao:16,cabeca:0,olha:dx>0?-1:1,area:[40,60]}); z.x=meio(c)+dx-z.w/2; z.bracos.frente=z.bracos.tras=3; Object.assign(z,o||{}); J.zumbis.push(z); return z; };
 lugar(50); let z=novo(52), armou=0, pulou=false; seg(3,()=>{ if(z.estado==='armando') armou+=dt; if(z.estado==='investindo') pulou=true; });
 ok(armou>=J.DIF().aviso-0.02&&pulou,'investida: encolhe '+armou.toFixed(2)+' s antes de se jogar');
 ok(J.saude.chaz.agarrado&&J.saude.chaz.vida===100,'sozinho ele agarra e nao morde (regra do LM)');
 lugar(50); z=novo(52); let errou=false; seg(2.5,()=>{ E.puloT=z.estado==='armando'&&z.preparo<0.1||(!c.noChao&&c.vy<0); E.esqT=!c.noChao; if(teve('investida_errou')) errou=true; }); solt(); ok(errou,'da pra pular por cima da investida');
 // ---- degrau ----
 lugar(84); c.y=15*16-c.h; z=novo(-90,{cacando:50}); z.y=16*16-z.h; seg(4); ok(z.y+z.h<=15*16+1,'quem caca escala o degrau');
 // ---- morte justa ----
 const AG=Z.agarrao; lugar(50); P[1].x=c.x-110; P[1].y=16*16-P[1].h; P[1].ajudaEm=0; [novo(22),novo(-22),novo(26)].forEach(q=>J.agarrar(q,c)); P[1].ajudaEm=0;
 ok(J.saude.chaz.agarrado.devorando,'tres derrubam (regra do LM)'); let aviso=false; seg(2.2,()=>{ if(els.perigo.textContent.startsWith('Derrubado')) aviso=true; });
 ok(teve('salvo_do_chao')&&!(J.saude.chaz.semBraco),'um amigo perto ainda tira um de cima nos primeiros instantes'); ok(aviso,'e a tela avisa');
 lugar(50); [novo(22),novo(-22),novo(26)].forEach(q=>J.agarrar(q,c)); seg(6); ok(!J.saude.chaz||J.saude.chaz.morto>0,'sem amigo perto, devoram');
 { const g=[AG.chanceArrancar,AG.partesMordida]; AG.chanceArrancar=1; AG.partesMordida=['braco']; lugar(50); J.agarrar(novo(22),c); J.agarrar(novo(-22),c); let av=0; for(let i=0;i<120*4&&!(J.saude.chaz&&J.saude.chaz.semBraco);i++){ J.atualizar(dt); if(els.perigo.textContent==='Vão arrancar seu braço!') av+=dt; } AG.chanceArrancar=g[0]; AG.partesMordida=g[1]; ok(av>1,'antes de arrancar o braco a tela avisa ('+av.toFixed(1)+' s)'); }
 J.mudarDificuldade('hardcore'); lugar(50); { const s=J.saudeDe(c); s.vida=40; J.machucar(c,'machado',1,{parte:'tronco'}); ok(s.vida>0&&!s.morto,'um golpe so nao mata quem ainda tem folga de vida'); seg(0.4); ok(!!els.perigo.textContent,'e a tela avisa: '+els.perigo.textContent); }
 // ---- dificuldade ----
 const D=['facil','medio','dificil','hardcore'].map(d=>Z.dificuldades[d]); for(const [k,cresce] of [['dano',1],['braco',1],['puxa',1],['ajudaDescanso',1],['municao',0]]) ok(D.every((d,i)=>!i||(cresce?d[k]>D[i-1][k]:d[k]<D[i-1][k])),k+(cresce?' sobe':' cai')+' com a dificuldade');
 // ---- missao: entra, guarda e devolve ----
 J.mudarDificuldade('medio'); lugar(50); J.ligarZumbis(true); const antes={tem:J.maos.tem.join(),itens:J.itens.length,npcs:J.npcs.length,alvos:J.alvos.length};
 J.comecarMissao('medio'); ok(M.ativa&&A.reserva===8&&A.cartuchos===6,'municao contada: 6 na arma e 8 na reserva'); seg(0.3); ok(els.missaoObjetivo.textContent.startsWith('Chegue no carro'),'objetivo na tela: '+els.missaoObjetivo.textContent);
 { const r=A.reserva; J.pegarMunicao(); ok(A.reserva===r+5,'caixa achada da 5'); A.cartuchos=0; A.reserva=0; A.espera=0; seg(0.1); ok(J.ARMA.tipo==='corpo','secou: vai pro taco'); }
 for(let i=0;i<6;i++) J.desenhar();
 J.sairMissao(); ok(!M.ativa&&A.reserva===null&&J.maos.tem.join()===antes.tem&&J.itens.length===antes.itens&&J.npcs.length===antes.npcs&&J.alvos.length===antes.alvos&&J.zumbis.length===9,'sair devolve a fase de teste como estava');
 // ---- o robo ganha e perde ----
 J.ligarCompanheiros(true);
 let ganhou=null; for(let n=1;n<=12&&!ganhou;n++){ const r=partida('medio',n); if(r.ganhou) ganhou=Object.assign(r,{n}); }
 ok(ganhou,'da pra ganhar no medio, so com os botoes: '+JSON.stringify(ganhou)); ok(ganhou&&M.ondas.every(o=>o.veio),'e as tres ondas vieram');
 semente(5); J.comecarMissao('medio'); seg(J.DADOS.missao.tempo.medio+8); ok(M.fim&&!M.fim.ganhou,'parado, perde: '+(M.fim&&M.fim.titulo+' / '+M.fim.texto));
 J.comecarMissao('medio'); ok(!M.fim&&M.t===0&&A.reserva===8,'tentar de novo comeca do zero');
 J.zumbis.length=0; M.t=M.limite-0.5; seg(1); ok(M.fim&&M.fim.titulo==='Escureceu','acabou a luz: perde');
 J.sairMissao(); seg(1); ok(A.reserva===null,'e a fase de teste volta livre');
 console.log(errs.length?'FALHAS: '+errs.length:'TUDO OK'); process.exitCode=errs.length?1:0;
},50);

// Testes do grupo: fogo amigo (sistemas/grupo.js), a mochila de cada um e a cabeca dos companheiros (sistemas/companheiros.js).
// Uso: node testes/testar_grupo.js   (precisa de saida/jogo.html: rode python3 construir.py antes)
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
 seg(5); J.desenhar(); if(J.cenaAtiva()) J.sairDaCena(true); seg(0.3); J.ligarZumbis(false); semente(7);
 const [c,r,f]=P, K=id=>J.kits[id], X=J.DADOS.companheiros;
 const novo=(col,o)=>{ const z=J.novoZumbi({id:'t',col,chao:16,cabeca:0,olha:1,area:[col-3,col+3]}); z.bracos.frente=z.bracos.tras=3; Object.assign(z,o||{}); J.zumbis.push(z); return z; };
 const lugar=(a,b,d)=>{ while(J.atual!==0) J.trocar(); solt(); J.zumbis.length=0; J.chumbos.length=0; J.ruidos.length=0; J.diretor.fila.length=0; J.dor.pausa=0; for(const k in J.relacoes) delete J.relacoes[k];
  [a,b,d].forEach((col,i)=>{ const p=P[i]; delete J.saude[p.id]; J.mudarSanidade(p.id,0); Object.assign(p,{x:col*16,y:16*16-p.h,vx:0,vy:0,acao:null,pego:null,pegando:null,comendo:null,curando:null,ajudaEm:0,ajudando:0,folego:100,semAr:false,ia:null,pisca:0,aviso:null}); K(p.id).arma.recarregando=false; K(p.id).arma.espera=0; }); c.olha=1; seg(0.1); };
 const ferido=id=>!!(J.saude[id]&&J.saude[id].feridas.length);

 // ---- 1. fogo amigo ----
 J.ligarCompanheiros(false);
 const bater=(de,arma,alvo)=>J.comoSe(de,()=>{ J.darArma(arma); J.arma.espera=0; de.olha=Math.sign(meio(alvo)-meio(de)); J.atirar(); });
 for(const louco of [false,true]){ const nome=louco?'louco: ':'normal: ';
  lugar(50,53,60); J.mudarSanidade('chaz',louco?-1:0); bater(c,'escopeta',r); seg(0.5); ok(ferido('rilley')===louco,nome+'tiro do jogador '+(louco?'machuca':'nao machuca')+' o amigo');
  lugar(50,51,60); J.mudarSanidade('chaz',louco?-1:0); bater(c,'taco',r); seg(0.5); ok(ferido('rilley')===louco,nome+'golpe do jogador '+(louco?'machuca':'nao machuca'));
  lugar(50,53,56); J.mudarSanidade('rilley',louco?-1:0); J.comoSe(r,()=>{ J.equipar('pistola'); J.arma.espera=0; r.olha=-1; J.atirar(); }); seg(0.5); ok(ferido('chaz')===louco,nome+'tiro do companheiro no jogador');
  lugar(50,53,55); J.mudarSanidade('rilley',louco?-1:0); J.comoSe(r,()=>{ J.arma.espera=0; r.olha=1; J.atirar(); }); seg(0.5); ok(ferido('frankie')===louco,nome+'tiro de companheiro em companheiro');
 }
 lugar(50,53,60); { const z=novo(56); bater(c,'pistola',r); seg(0.5); ok(z.furos.length>0&&!ferido('rilley'),'a bala passa pelo amigo e acerta o infectado atras'); }
 J.sairMissao(); lugar(50,53,60);

 J.ligarCompanheiros(true); { const m=J.acoes.moveis[0], mc=Math.floor(m.x/16); lugar(mc,mc+1,mc-1); c.x=m.x-c.w/2; r.x=c.x+30; seg(0.05); ok(J.acoes.movelPerto===m&&!J.pertoDe,'companheiro do lado nao atrapalha abrir o armario'); } J.ligarCompanheiros(false);
 // ---- 2. mochila de cada um ----
 for(const id of ['rilley','frankie']) ok(K(id).mochila!==K('chaz').mochila&&K(id).maos.tem.length>0,id+' tem mochila e arma proprias: '+K(id).maos.tem);
 K('chaz').maos.tem.splice(0,9,'escopeta'); J.equipar('escopeta'); J.mochila.itens={curativo:2};
 J.trocar(); ok(J.arma===K('rilley').arma&&J.mochila===K('rilley').mochila&&J.arma.id==='pistola','trocar de personagem troca arma e mochila');
 J.arma.cartuchos=5; J.trocar(); J.trocar(); ok(J.arma.id==='escopeta'&&K('rilley').arma.cartuchos===5,'e as balas de cada um ficam com cada um');
 J.mochila.itens.curativo=2; const cr=K('rilley').mochila.itens.curativo; lugar(50,52,70);
 ok(J.amigoPerto()===r&&J.darDaMochila('curativo','coisa')&&J.mochila.itens.curativo===1&&K('rilley').mochila.itens.curativo===cr+1,'da pra dar um curativo pra quem esta do lado');
 ok(!J.darDaMochila('escopeta','arma')&&J.maos.tem.includes('escopeta'),'nao da a unica arma');
 J.mochila.tem=true; J.darArma('revolver'); J.arma.cartuchos=3; K('rilley').mochila.tem=true; ok(J.darDaMochila('revolver','arma')&&!J.maos.tem.includes('revolver')&&J.arma.id==='escopeta'&&K('rilley').guardadas.revolver.cartuchos===3,'a arma vai com as balas que tinha');
 lugar(50,60,70); ok(!J.amigoPerto()&&!J.darDaMochila('curativo','coisa'),'longe nao da');
 { const antes=J.mochila.itens.curativo; const it=J.itens.find(i=>i.tipo==='curativo'&&i.noChao); c.x=it.x-c.w/2; seg(0.1); J.pegarItem(it); J.trocar(); seg(1.5); ok(K('chaz').mochila.itens.curativo===antes+1,'trocou no meio de pegar: o item vai pra quem pegou'); while(J.atual!==0) J.trocar(); }
 const antes=JSON.stringify([K('chaz').maos,K('rilley').maos,K('frankie').maos,K('chaz').mochila,K('rilley').mochila]);
 J.comecarMissao('medio'); ok(K('chaz').arma.reserva===8&&K('rilley').arma.reserva===6&&K('rilley').arma.id==='pistola','missao: municao contada pra cada um');
 r.x=c.x+20; seg(0.1); { const a=K('chaz').arma.reserva,b=K('rilley').arma.reserva, foi=J.darDaMochila('escopeta','municao'); ok(foi&&K('chaz').arma.reserva===a-3&&K('rilley').arma.reserva===b+6,'dar municao: meia caixa sai de um e vira meia caixa pra arma do outro'); }
 J.sairMissao(); ok(JSON.stringify([K('chaz').maos,K('rilley').maos,K('frankie').maos,K('chaz').mochila,K('rilley').mochila])===antes&&K('rilley').arma.reserva===null,'sair da missao devolve a mochila de todo mundo');

 // ---- 3. companheiros ----
 J.ligarCompanheiros(true); const pronto=()=>{ for(const id of ['chaz','rilley','frankie']){ K(id).mochila.tem=true; K(id).mochila.itens={curativo:1}; }
  for(const [p,l] of [[c,['escopeta']],[r,['pistola','faca']],[f,['taco']]]){ K(p.id).maos.tem.splice(0,99,...l); J.comoSe(p,()=>{ J.darArma(l[0]); J.arma.cartuchos=J.ARMA.cartuchos||0; J.arma.recarregando=false; J.arma.espera=0; }); } };
 lugar(40,40,40); pronto(); c.x=55*16; seg(4); const ds=[r,f].map(p=>Math.abs(meio(p)-meio(c)));
 ok(ds.every(d=>d<110)&&Math.abs(meio(r)-meio(f))>=30&&Math.min(...ds)>=20,'seguem e nao ficam um em cima do outro ('+ds.map(Math.round)+')');
 lugar(50,48,46); pronto(); let z=novo(57,{olha:1,estado:'vagando'}); z.t=-99; const t0=J.montarEstado().tiros.total.disparos; seg(3,()=>{ z.estado='vagando'; z.t=-99; z.olha=1; z.vx=0; }); ok(J.montarEstado().tiros.total.disparos===t0&&!z.furos.length,'infectado que nao percebeu: ninguem atira');
 lugar(50,48,46); pronto(); z=novo(58,{estado:'perseguindo',olha:-1}); seg(5); ok(J.montarEstado().tiros.total.disparos>t0||z.estado==='morto','percebeu o grupo: os companheiros lutam');
 lugar(50,45,30); pronto(); const perto=novo(43,{estado:'perseguindo'}), g=novo(51); J.agarrar(g,c); r.ajudaEm=1e9; seg(0.4); ok(r.ia&&r.ia.zumbi===g,'primeiro quem esta em cima de um amigo, mesmo com outro mais perto');
 lugar(50,48,30); pronto(); z=novo(51,{estado:'perseguindo'}); z.estado='atordoado'; z.atordoado=9; z.x=meio(r)+34-z.w/2; let dmax=0; seg(1.2,()=>{ z.atordoado=9; z.vida=99; z.vidaCabeca=99; z.vx=0; dmax=Math.max(dmax,Math.abs(meio(r)-meio(z))); }); ok(dmax>50,'com arma de fogo abre distancia ('+Math.round(dmax)+' px)');
 J.comecarMissao('medio'); J.zumbis.length=0; { const a=K('rilley').arma; a.cartuchos=0; a.reserva=0; K('rilley').guardadas.pistola.reserva=0; z=novo(20,{estado:'atordoado',atordoado:9}); z.x=r.x-40; seg(1,()=>{ z.atordoado=9; z.vida=99; z.vidaCabeca=99; }); ok(K('rilley').arma.id==='faca','sem bala passa pra faca'); }
 J.sairMissao(); lugar(50,48,46); pronto(); K('rilley').arma.cartuchos=4; seg(6); ok(K('rilley').arma.cartuchos===12,'recarrega quando acalma');
 lugar(50,47,46); pronto(); J.machucar(r,'mordida',1,{parte:'perna'}); J.saude.rilley.infeccao=null; seg(7); ok(J.saude.rilley.feridas.every(q=>q.curativo)&&K('rilley').mochila.itens.curativo===0,'ferido: usa o proprio curativo');
 lugar(50,47,46); pronto(); J.machucar(r,'mordida',1,{parte:'braco'}); z=novo(50,{estado:'perseguindo'}); z.x=meio(r)+40; r.acao=null; const xr=meio(r); seg(0.8,()=>{ z.atordoado=9; z.estado='atordoado'; z.vida=99; z.vidaCabeca=99; }); ok(meio(r)<xr-20&&(!r.curando||meio(z)-meio(r)>=X.ia.seguro),'ferido com infectado perto: recua antes de se tratar');
 const pede=am=>{ lugar(50,47,30); pronto(); K('chaz').mochila.itens.curativo=0; K('frankie').mochila.itens.curativo=0; J.relacaoDe('chaz','rilley').amizade=am; J.machucar(c,'arranhao',1); seg(2); return K('chaz').mochila.itens.curativo; };
 ok(pede(5)===1,'voce ferido e sem curativo: quem tem leva um'); ok(pede(0)===0,'com amizade no zero nao divide');
 { lugar(50,48,46); J.comecarMissao('medio'); J.zumbis.length=0; for(const g of [K('chaz').arma,K('chaz').guardadas.escopeta]) g.cartuchos=g.reserva=0; K('rilley').arma.reserva=20; r.x=c.x-60; seg(3,()=>{J.zumbis.length=0}); ok(J.balasEm(K('chaz'),'escopeta')>0&&K('rilley').arma.reserva===14,'voce sem bala: quem tem sobra leva municao'); J.sairMissao(); }
 const socorro=am=>{ lugar(50,54,30); pronto(); J.comoSe(r,()=>{}); K('rilley').maos.tem.splice(0,9,'faca'); J.comoSe(r,()=>J.equipar('faca')); J.relacaoDe('chaz','rilley').amizade=am; z=novo(48); J.agarrar(z,c); let t=0; for(;t<600&&!(J.saude.chaz.agarrado&&J.saude.chaz.agarrado.ajuda);t++){ J.saude.chaz.agarrado&&(J.saude.chaz.agarrado.t=Math.min(J.saude.chaz.agarrado.t,3)); J.atualizar(dt); } return t/120; };
 { const a=socorro(5),b=socorro(0); ok(b>a+0.3&&b<5,'pouca amizade: socorre mais tarde ('+a.toFixed(2)+' s contra '+b.toFixed(2)+' s)'); }
 ok(Object.keys(J.DADOS.personagens.jogaveis).filter(id=>['chaz','rilley','frankie','lm'].includes(id)).every(id=>X.temperamentos[id]&&X.kits.fase[id]&&X.kits.missao[id]),'os quatro tem temperamento e kit');
 // ---- na luta com chefe a cabeca deles fica parada ----
 J.comecarChefe('medio'); seg(1); ok(!P.some(p=>p.ia&&p.ia.faz==='lutar')&&K('chaz')===J.kitDe(r),'chefe: mochila dividida e quem manda nos amigos e o chefe'); J.sairMissao();
 // ---- 60 s soltos na fase de teste ----
 lugar(60,58,56); pronto(); J.ligarZumbis(true); let ruim=null; for(let i=0;i<120*60&&!ruim;i++){ if(i%100===0){ solt(); if(Math.random()<0.6) E.dirT=true; else E.esqT=Math.random()<0.5; E.puloT=Math.random()<0.2; } if(i%90===0) J.atirar(); if(i%900===0) J.trocar(); J.atualizar(dt); if(i%200===0) J.desenhar(); for(const p of P) if(!isFinite(p.x+p.y+p.vx)) ruim=p.id; }
 ok(!ruim,'60 s soltos com infectados, trocando de personagem, sem quebrar'); ok(!evs().some(e=>e.tipo==='acertou_parceiro'),'e ninguem do grupo se acertou');
 console.log(errs.length?'FALHAS: '+errs.length:'TUDO OK'); process.exitCode=errs.length?1:0;
},50);
